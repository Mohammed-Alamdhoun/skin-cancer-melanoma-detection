"""Model architectures, ported verbatim from the training notebook.

These class definitions must match the ones used during training so that the
saved ``state_dict`` weights load cleanly. The backbones are instantiated with
``weights=None`` because the trained checkpoints already contain every weight;
this avoids downloading the ImageNet pretrained weights at inference time.
"""

import torch
import torch.nn as nn
from torchvision import models


# --------------------------------------------------------------------------- #
# U-Net (segmentation)
# --------------------------------------------------------------------------- #
def crop_tensor(target, tensor):
    """Align the spatial dims of a skip-connection tensor to the decoder tensor."""
    _, _, h, w = target.size()
    return tensor[:, :, :h, :w]


class UNet(nn.Module):
    def __init__(self, in_channels=3, out_channels=1):
        super().__init__()

        # Encoder (downward path)
        self.enc1 = self.conv_block(in_channels, 64)
        self.enc2 = self.conv_block(64, 128)
        self.enc3 = self.conv_block(128, 256)
        self.enc4 = self.conv_block(256, 512)

        self.pool = nn.MaxPool2d(2)

        # Decoder (upward path)
        self.up3 = nn.ConvTranspose2d(512, 256, 2, stride=2)
        self.dec3 = self.conv_block(512, 256)

        self.up2 = nn.ConvTranspose2d(256, 128, 2, stride=2)
        self.dec2 = self.conv_block(256, 128)

        self.up1 = nn.ConvTranspose2d(128, 64, 2, stride=2)
        self.dec1 = self.conv_block(128, 64)

        self.out_conv = nn.Conv2d(64, out_channels, 1)

    def conv_block(self, in_ch, out_ch):
        return nn.Sequential(
            nn.Conv2d(in_ch, out_ch, 3, padding=1),
            nn.ReLU(inplace=True),
            nn.Conv2d(out_ch, out_ch, 3, padding=1),
            nn.ReLU(inplace=True),
        )

    def forward(self, x):
        e1 = self.enc1(x)
        e2 = self.enc2(self.pool(e1))
        e3 = self.enc3(self.pool(e2))
        e4 = self.enc4(self.pool(e3))

        d3 = self.up3(e4)
        e3 = crop_tensor(d3, e3)
        d3 = torch.cat([d3, e3], dim=1)
        d3 = self.dec3(d3)

        d2 = self.up2(d3)
        e2 = crop_tensor(d2, e2)
        d2 = torch.cat([d2, e2], dim=1)
        d2 = self.dec2(d2)

        d1 = self.up1(d2)
        e1 = crop_tensor(d1, e1)
        d1 = torch.cat([d1, e1], dim=1)
        d1 = self.dec1(d1)

        return self.out_conv(d1)


# --------------------------------------------------------------------------- #
# Hybrid ResNet50 + ViT-B/16 (classification)
# --------------------------------------------------------------------------- #
class HybridModel(nn.Module):
    def __init__(self):
        super().__init__()

        # ResNet50 feature extractor (drop the final fc layer)
        resnet = models.resnet50(weights=None)
        self.resnet = nn.Sequential(*list(resnet.children())[:-1])

        # ViT-B/16 feature extractor (replace classification head with identity)
        self.vit = models.vit_b_16(weights=None)
        vit_features = self.vit.heads.head.in_features
        self.vit.heads.head = nn.Identity()

        self.classifier = nn.Sequential(
            nn.Linear(2048 + vit_features, 512),
            nn.BatchNorm1d(512),
            nn.ReLU(),
            nn.Dropout(0.5),
            nn.Linear(512, 2),
        )

    def forward(self, x):
        r = self.resnet(x)
        r = torch.flatten(r, 1)
        v = self.vit(x)
        x = torch.cat([r, v], dim=1)
        return self.classifier(x)
