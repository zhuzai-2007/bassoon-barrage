import {stage} from './stage.js'
import {initial} from './game.js'
const draw=stage(document.querySelector('canvas'))
const s=initial()
function frame(t){draw(s,'home',t*.001);requestAnimationFrame(frame)}
frame(0)
