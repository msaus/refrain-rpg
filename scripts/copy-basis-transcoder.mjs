import { cp, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const source = resolve('node_modules/three/examples/jsm/libs/basis');
const destination = resolve('public/basis');
await mkdir(destination, { recursive: true });
await cp(source, destination, { recursive: true, force: true });
console.log('Basis Universal transcoder copied to public/basis.');
