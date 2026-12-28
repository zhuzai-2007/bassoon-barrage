// Base the next practice suggestion solely on measured performance.
export function noteFor(s, role) {
  if (role === 0 && s.floods) return '长号积水造成停声。找一处休止，分两次按排水键。'
  if (role === 1 && s.loss > 0.15)
    return '巴松被撞后失去 ' + s.loss.toFixed(1) + ' 秒。看滑管起伸再低头，越过头顶就松键。'
  if (s.cut[role] > s.bad[role] && s.cut[role] > 0.1)
    return role
      ? s.manual
        ? '断音偏多。留意菱形标记，起音时重新按音区键。'
        : '断音偏多。把低头安排在休止里，下一音前抬头。'
      : '断音偏多。缩短排水时间，下一音前复位。'
  if (s.bad[role] > 0.1)
    return role
      ? '错音累计 ' + s.bad[role].toFixed(1) + ' 秒。先看下一句的八度，休止时提前换区。'
      : '错音累计 ' + s.bad[role].toFixed(1) + ' 秒。优先选离当前位置最近的合法把位。'
  return role
    ? '这次音区和起音都很稳。试着在长号接句时观察滑管。'
    : '这次换把很稳。下次试试同一个音的其他合法把位。'
}
