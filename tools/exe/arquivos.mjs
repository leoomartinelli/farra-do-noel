import sea from 'node:sea';
globalThis.FARRA_ARQUIVOS = new Map(JSON.parse(sea.getAsset('lista', 'utf8')).map((k) => [k, Buffer.from(sea.getRawAsset(k))]));
