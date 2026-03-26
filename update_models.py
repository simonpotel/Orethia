import os

models_dirs = ['client/public/models/hex/tiles', 'client/public/models/medieval']
target_file = 'client/src/network/client/availableModels.ts'

gltf_files = []
for models_dir in models_dirs:
    for root, dirs, files in os.walk(models_dir):
        for f in files:
            if f.endswith('.gltf') or f.endswith('.glb'):
                path = os.path.join(root, f)
                rel_path = path.replace('\\', '/').split('client/public/models/')[1]
                gltf_files.append(f'    "{rel_path}",')

with open(target_file, 'r', encoding='utf-8') as f:
    content = f.read()

# remove old hex/tiles and medieval lines
lines = content.split('\n')
new_lines = [line for line in lines if 'hex/tiles/' not in line and 'medieval/' not in line]

insert_idx = -1
for i, line in enumerate(new_lines):
    if 'export const AVAILABLE_MODELS = [' in line:
        insert_idx = i + 1
        break

if insert_idx != -1:
    new_lines = new_lines[:insert_idx] + gltf_files + new_lines[insert_idx:]

with open(target_file, 'w', encoding='utf-8') as f:
    f.write('\n'.join(new_lines))

print(f"Added {len(gltf_files)} models")
