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

target_hexes = {
    '#12291D': ['bg-primary', 'text-primary', 'ring-offset-primary', 'from-primary', 'to-primary'],
    '#1F3D2B': ['bg-elevated', 'from-elevated', 'to-elevated'],
    '#172F22': ['bg-card', 'from-card', 'to-card'],
    '#E8DCC4': ['text-secondary', 'text-accent-sand', 'bg-accent-sand', 'border-accent-sand', 'ring-accent-sand', 'decoration-accent-sand'],
    '#F5F0E6': ['text-primary', 'bg-primary'],
    '#8B5CF6': ['bg-accent-purple', 'text-accent-purple', 'border-accent-purple', 'ring-accent-purple', 'selection:bg-accent-purple'],
    '#D8C8A8': ['text-secondary', 'text-muted'],
    '#A9AA9D': ['text-muted', 'placeholder:text-muted']
}

for fpath in files_to_process:
    if os.path.exists(fpath):
        with open(fpath, 'r', encoding='utf-8') as f:
            lines = f.readlines()
        for idx, line in enumerate(lines):
            for hex_code in target_hexes:
                if hex_code in line:
                    print(f"{fpath}:{idx+1}: {line.strip()}")
