import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

interface ModelInfo {
    fileName: string;
    enumName: string;
    relativePath: string;
}

class ModelScanner {
    private projectRoot: string;
    private modelsDir: string;
    private tsFilePath: string;
    private cppFilePath: string;

    constructor() {
        const __dirname = path.dirname(fileURLToPath(import.meta.url));
        this.projectRoot = path.resolve(__dirname, '..');
        this.modelsDir = path.join(this.projectRoot, 'public', 'models');
        this.tsFilePath = path.join(this.projectRoot, 'src', 'network', 'client', 'messageTypes.ts');
        this.cppFilePath = path.resolve(this.projectRoot, '..', 'server', 'includes', 'net', 'Message.hpp');
    }

    private fileNameToEnumName(fileName: string, relativePath: string): string {
        let name = fileName.replace(/\.glb$/i, '');

        const pathParts = relativePath.split('/');
        if (pathParts.length > 1) {
            const folder = pathParts[pathParts.length - 2];
            name = folder + '_' + name;
        }

        name = name.replace(/\s+/g, '');
        name = name.replace(/[()]/g, '_');
        name = name.replace(/_+/g, '_');
        name = name.replace(/^_|_$/g, '');

        return name;
    }

    private scanDirectory(dirPath: string, baseDir: string = dirPath): ModelInfo[] {
        const models: ModelInfo[] = [];
        const entries = fs.readdirSync(dirPath, { withFileTypes: true });

        for (const entry of entries) {
            const fullPath = path.join(dirPath, entry.name);

            if (entry.isDirectory()) {
                models.push(...this.scanDirectory(fullPath, baseDir));
            } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.glb')) {
                const relativePath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
                const enumName = this.fileNameToEnumName(entry.name, relativePath);

                models.push({ fileName: entry.name, enumName, relativePath });
            }
        }

        return models;
    }

    private makeEnumNamesUnique(models: ModelInfo[]): ModelInfo[] {
        const nameCount = new Map<string, number>();
        const result: ModelInfo[] = [];

        for (const model of models) {
            let uniqueName = model.enumName;
            const count = nameCount.get(model.enumName) || 0;

            if (count > 0) {
                uniqueName = `${model.enumName}_${count + 1}`;
            }

            nameCount.set(model.enumName, count + 1);
            result.push({ ...model, enumName: uniqueName });
        }

        return result;
    }

    private generateTypeScriptCode(models: ModelInfo[]): { entityType: string; availableModels: string } {
        const sorted = [...models].sort((a, b) => a.relativePath.localeCompare(b.relativePath));
        const uniqueModels = this.makeEnumNamesUnique(sorted);

        let entityType = 'export const EntityType = {\n';
        uniqueModels.forEach((model, index) => {
            entityType += `    ${model.enumName}: ${index + 1},\n`;
        });
        entityType += '} as const;\n\nexport type EntityType = typeof EntityType[keyof typeof EntityType];';

        let availableModels = 'export const AVAILABLE_MODELS = [\n';
        const chunks: string[] = [];
        let currentChunk: string[] = [];

        uniqueModels.forEach((model) => {
            currentChunk.push(`"${model.relativePath}"`);
            if (currentChunk.length >= 5) {
                chunks.push('    ' + currentChunk.join(', '));
                currentChunk = [];
            }
        });

        if (currentChunk.length > 0) {
            chunks.push('    ' + currentChunk.join(', '));
        }

        availableModels += chunks.join(',\n') + '\n] as const;';

        return { entityType, availableModels };
    }

    private generateCppCode(models: ModelInfo[]): { entityType: string; availableModels: string } {
        const sorted = [...models].sort((a, b) => a.relativePath.localeCompare(b.relativePath));
        const uniqueModels = this.makeEnumNamesUnique(sorted);

        let entityType = 'enum class EntityType {\n';
        uniqueModels.forEach((model, index) => {
            entityType += `    ${model.enumName} = ${index + 1},\n`;
        });
        entityType += '};';

        let availableModels = 'static const char* AVAILABLE_MODELS[] = {\n';
        const chunks: string[] = [];
        let currentChunk: string[] = [];

        uniqueModels.forEach((model) => {
            currentChunk.push(`"${model.relativePath}"`);
            if (currentChunk.length >= 5) {
                chunks.push('    ' + currentChunk.join(', '));
                currentChunk = [];
            }
        });

        if (currentChunk.length > 0) {
            chunks.push('    ' + currentChunk.join(', '));
        }

        availableModels += chunks.join(',\n') + '\n};';

        return { entityType, availableModels };
    }

    private updateTypeScriptFile(entityTypeCode: string, availableModelsCode: string): void {
        let content = fs.readFileSync(this.tsFilePath, 'utf-8');

        const entityTypeRegex = /export const EntityType = \{[\s\S]*?\} as const;\n\nexport type EntityType = typeof EntityType\[keyof typeof EntityType\];/;
        content = content.replace(entityTypeRegex, entityTypeCode);

        const availableModelsRegex = /export const AVAILABLE_MODELS = \[[\s\S]*?\] as const;/;
        content = content.replace(availableModelsRegex, availableModelsCode);

        fs.writeFileSync(this.tsFilePath, content, 'utf-8');
        console.log('TypeScript file updated:', this.tsFilePath);
    }

    private updateCppFile(entityTypeCode: string, availableModelsCode: string): void {
        let content = fs.readFileSync(this.cppFilePath, 'utf-8');

        const entityTypeRegex = /enum class EntityType \{[\s\S]*?\};/;
        content = content.replace(entityTypeRegex, entityTypeCode);

        const availableModelsRegex = /static const char\* AVAILABLE_MODELS\[\] = \{[\s\S]*?\};/;
        content = content.replace(availableModelsRegex, availableModelsCode);

        fs.writeFileSync(this.cppFilePath, content, 'utf-8');
        console.log('C++ file updated:', this.cppFilePath);
    }

    public run(): void {
        console.log('Scanning models directory:', this.modelsDir);

        const models = this.scanDirectory(this.modelsDir);
        console.log(`Found ${models.length} models`);

        const tsCode = this.generateTypeScriptCode(models);
        this.updateTypeScriptFile(tsCode.entityType, tsCode.availableModels);

        const cppCode = this.generateCppCode(models);
        this.updateCppFile(cppCode.entityType, cppCode.availableModels);

        console.log('Done');
    }
}

new ModelScanner().run();
