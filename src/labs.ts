import { barrier, well } from './waves'
import { Lab } from './lab'
import { slits } from './slits'
import { oscillator, uncertainty } from './gauss'
import { hydrogen } from './cloud'
import { spin, blochLab } from './spin'
import { entangled, deco } from './open'
import { workbench } from './editor'
export const labs: Lab[] = [
  slits,
  barrier,
  well,
  oscillator,
  hydrogen,
  uncertainty,
  spin,
  blochLab,
  entangled,
  deco,
  workbench,
]
export const initial = 5
