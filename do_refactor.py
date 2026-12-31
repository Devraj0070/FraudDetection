import os
import glob

files = glob.glob('frontend/src/**/*.tsx', recursive=True)

for filepath in files:
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    content = content.replace('[primary]', 'primary')
    content = content.replace('[card]', 'card')
    content = content.replace('[elevated]', 'elevated')
    content = content.replace('[secondary]', 'text-secondary')
    content = content.replace('[muted]', 'text-muted')
    content = content.replace('[accent-sand]', 'accent-sand')
    content = content.replace('[accent-purple]', 'accent-purple')

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

print("Second pass refactoring complete.")
