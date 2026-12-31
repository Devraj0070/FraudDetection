import shutil
import os

src_dir = r"C:\Users\RaVen_MasTerS0\Pictures\My design\safepay-colors\frontend"
dst_dir = r"C:\Users\RaVen_MasTerS0\Desktop\fraud-detection-system\fraud-detection-system\frontend"

for root, dirs, files in os.walk(src_dir):
    rel_path = os.path.relpath(root, src_dir)
    target_root = os.path.join(dst_dir, rel_path) if rel_path != '.' else dst_dir
    os.makedirs(target_root, exist_ok=True)
    for file in files:
        src_file = os.path.join(root, file)
        dst_file = os.path.join(target_root, file)
        shutil.copy2(src_file, dst_file)
        print(f"Copied {src_file} -> {dst_file}")

print("Copy completed successfully.")
