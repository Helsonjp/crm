// CLI: baixa e registra fotos realistas de demonstração para os imóveis.
// Uso: node server/src/seed-photos.js [--force]
import { seedPropertyPhotos } from './property-photos.js';

const force = process.argv.includes('--force');
const result = await seedPropertyPhotos({ force });
console.log(JSON.stringify(result, null, 2));
