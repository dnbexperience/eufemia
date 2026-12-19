#!/bin/bash

set -e # Exit immediately if a command exits with a non-zero status.

echo 'Building cjs bundle ...'

NODE_ENV=production \
BABEL_ENV=cjs \
babel ./src \
--extensions '.cjs,.js,.ts,.tsx,.png,.snap' \
--config-file ./babel.config.js \
--out-dir ./build/cjs \
--copy-files \
--no-copy-ignored \
--ignore 'src/esm,src/umd,src/core,**/*.test.*,**/__tests__/**/*,**/*.d.ts'

echo 'Copy additional files to cjs ...'

# Babel compiles .cjs files to .js, but modules require them by their .cjs name.
(cd src && find . -name '*.cjs' -not -path '*/__tests__/*') | while read -r file; do
  mkdir -p "./build/cjs/$(dirname "$file")"
  cp "./src/$file" "./build/cjs/$file"
done

OUT_DIR=./build/cjs babel-node --extensions .js,.ts,.tsx ./scripts/postbuild/copyTypeScriptFiles.js
OUT_DIR=./build/cjs babel-node --extensions .js,.ts,.tsx ./scripts/postbuild/copyStyles.js

echo 'Copy extra cjs package.json ...'

cp ./src/cjs/package.json ./build/cjs/package.json

echo 'Building cjs bundle done!'