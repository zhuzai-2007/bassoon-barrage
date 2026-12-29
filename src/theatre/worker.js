import { renderer } from './view.js'
let render
self.onmessage = ({ data }) => {
  try {
    let markers
    if (data.canvas) render = renderer(data.canvas)
    else markers = render(data).markers
    self.postMessage({ ready: true, markers })
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}
