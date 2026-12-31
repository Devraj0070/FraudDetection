import os
import re

files_to_process = [
    "frontend/src/app/forgot-password/page.tsx",
    "frontend/src/app/login/page.tsx",
    "frontend/src/app/register/page.tsx",
    "frontend/src/components/ui/ResendCountdown.tsx",
    "frontend/src/components/ui/OtpInput.tsx",
    "frontend/src/app/admin/page.tsx",
    "frontend/src/app/page.tsx",
    "frontend/src/components/3d/SafeHouse3D.tsx",
    "frontend/src/components/layout/Navbar.tsx",
    "frontend/src/app/transactions/page.tsx",
    "frontend/src/app/dashboard/page.tsx",
    "frontend/src/app/transfer/page.tsx",
    "frontend/src/components/ui/Modal.tsx",
    "frontend/src/components/ui/Badge.tsx",
    "frontend/src/components/layout/Footer.tsx",
    "frontend/src/components/layout/CustomerNavbar.tsx",
    "frontend/src/app/not-found.tsx",
]

hex_pattern = re.compile(r'#[0-9a-fA-F]{3,8}')

found_colors = set()
for fpath in files_to_process:
    if os.path.exists(fpath):
        with open(fpath, 'r', encoding='utf-8') as f:
            content = f.read()
            matches = hex_pattern.findall(content)
            for m in matches:
                found_colors.add(m)
            # Also check for rgba occurrences
            if 'rgba' in content:
                print(f"Found rgba in {fpath}")

print("Found hex colors:", found_colors)
