import test from 'node:test'
import assert from 'node:assert/strict'
import {plots,facade} from '../public/parcelas.js'
import {sites,newWorld} from '../public/mundo.js'
import {mapHeight,mapWidth} from '../public/calles.js'
import {grain} from '../public/relieve.js'

test('Cada obra conserva su entrada y sitúa los marcadores en la fachada visual',()=>{
  assert.equal(plots.length,sites.length)
  for(const [i,site] of sites.entries()){
    const [x,y,w]=plots[i]
    const home={...site},shop={...site,y:site.y-14}
    assert.deepEqual(facade(home),[x,y])
    assert.deepEqual(facade(shop),[x,y-14])
    assert.deepEqual(home,site)
    assert.ok(x>w/2&&x+w/2<mapWidth&&y>w*.8&&y<mapHeight)
    for(const [u,v,size] of plots.slice(i+1)){
      assert.ok(Math.abs(u-x)>(size+w)/2||Math.abs(v-y)>Math.max(w,size))
    }
  }
})

test('El mapa mantiene las viviendas y comercios originales y la textura es reproducible',()=>{
  const w=newWorld(),seed=w.seed
  for(const entry of [...w.homes,...w.shops]){
    assert.deepEqual(facade(entry),[entry.x,entry.y])
    const value=grain(entry.x,entry.y)
    assert.ok(value>=0&&value<1)
    assert.equal(grain(entry.x,entry.y),value)
  }
  assert.equal(w.seed,seed)
})
