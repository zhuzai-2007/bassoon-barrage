import { renderer } from './view.js'
let render
self.onmessage = ({ data }) => {
  try {
    if (data.canvas) render = renderer(data.canvas)
    else render(data)
    self.postMessage({ ready: true })
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}
