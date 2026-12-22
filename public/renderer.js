import { stage } from './stage.js'
let draw
self.onmessage = ({ data }) => {
  if (data.canvas) draw = stage(data.canvas)
  else {
    draw(...data)
    self.postMessage(true)
  }
}
