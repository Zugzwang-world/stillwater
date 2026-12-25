// Copies the interfaces of our contracts out of the build, so the app needs no Solidity tools.
import { readFileSync, writeFileSync } from 'node:fs'

const abi = (name: string) =>
  JSON.parse(readFileSync(new URL(`out/${name}.sol/${name}.json`, import.meta.url), 'utf8')).abi
const deal = abi('Deal')
const list = abi('SharedList')
writeFileSync(new URL('../app/src/abi.json', import.meta.url), JSON.stringify({ deal, list }) + '\n')
