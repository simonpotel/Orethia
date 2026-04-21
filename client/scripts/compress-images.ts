import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const root = process.cwd();
const ignoreDirs = ['node_modules', 'dist', '.git', '.gemini', 'scripts'];
const excludeDirs = ['public/models'];
const imageExts = ['.png', '.jpg', '.jpeg', '.PNG', '.JPG', '.JPEG'];
const textExts = ['.ts', '.tsx', '.js', '.jsx', '.html', '.css', '.scss', '.json', '.yaml', '.yml'];

function walk(dir: string): string[] {
    let results: string[] = [];
    const list = fs.readdirSync(dir);
    for (const file of list) {
        const filePath = path.join(dir, file);
        const relPath = path.relative(root, filePath);
        
        if (excludeDirs.some(ex => relPath === ex || relPath.startsWith(ex + path.sep))) {
            continue;
        }

        const stat = fs.statSync(filePath);
        if (stat && stat.isDirectory()) {
            if (!ignoreDirs.includes(file)) {
                results = results.concat(walk(filePath));
            }
        } else {
            results.push(filePath);
        }
    }
    return results;
}

async function run() {
    const allFiles = walk(root);
    const images = allFiles.filter(f => imageExts.includes(path.extname(f)));
    const textFiles = allFiles.filter(f => textExts.includes(path.extname(f)));

    for (const img of images) {
        const ext = path.extname(img);
        const webp = img.replace(new RegExp(`\\${ext}$`), '.webp');
        
        try {
            await sharp(img)
                .webp({ quality: 75, effort: 6 })
                .toFile(webp);
            
            fs.unlinkSync(img);
            
            const oldName = path.basename(img);
            const newName = path.basename(webp);

            for (const textFile of textFiles) {
                const content = fs.readFileSync(textFile, 'utf8');
                if (content.includes(oldName)) {
                    fs.writeFileSync(textFile, content.split(oldName).join(newName));
                }
            }
            console.log(`Converted: ${oldName} -> ${newName}`);
        } catch (err) {
            console.error(`Error ${img}:`, err);
        }
    }
}

run();
