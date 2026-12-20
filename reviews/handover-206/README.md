# Shutdown after a reduced-motion second login (#206, head b64fc370)

Animated login → logout → login under reduced motion (no entrance, so no handover) → motion back on → Log out.
Frames: the session before logout, then the shutdown at about 60, 400 and 1200 ms. The first shutdown frame
starts from full glass coverage and the camera pulls back to the workstation without a jump.
Chromium with Metal GPU at 375 and 1280 px, light and dark. Script: local one-off /tmp/la/handover.py.
