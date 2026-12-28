"""Author isolated synthetic notes for the six unsampled desks. No input audio.

From the project root run python3 scripts/synth-winds.py with numpy, scipy
and ffmpeg. Presets are artistic choices, not instrument measurements.
"""
import subprocess
from pathlib import Path

import numpy as np
from scipy import signal

RATE = 32000
TIME = np.arange(4 * RATE) / RATE
TAU = 2 * np.pi
# Pitch anchors, pressure rise, initial bend, vibrato, spectral tilt, breath,
# broad bore resonances as (centre Hz, octave bandwidth, linear emphasis).
PATCHES = {
    'LC': ([43, 48, 53], .026, -9, 1.3, 1.13, .016,
           [(380, .48, 1.5), (1320, .31, 1.7), (2660, .21, 1.1)]),
    'SA': ([55, 60, 65], .013, -22, 5.4, .92, .025,
           [(670, .54, 1.6), (1410, .39, 2.3), (2980, .32, 1.5)]),
    'ST': ([48, 53, 58], .019, -28, 4.5, .97, .033,
           [(485, .55, 2.2), (1080, .33, 1.9), (2230, .29, 1.65)]),
    'SB': ([36, 41, 46], .024, -14, 2.8, .89, .028,
           [(285, .46, 1.5), (723, .4, 2.5), (1820, .28, 2.1)]),
    'BT': ([40, 45, 50], .017, 12, 1.2, .86, .009,
           [(230, .56, 1.3), (590, .54, 2.2), (1720, .53, 2.8)]),
    'EU': ([45, 50, 55, 59], .033, -11, 3.1, 1.26, .007,
           [(297, .62, 2.3), (722, .43, 2.5), (1210, .36, .8)]),
}


def note(label, midi):
    _, attack, bend, vibrato, rolloff, breath, bands = PATCHES[label]
    rng = np.random.default_rng(257 * midi + int.from_bytes(label.encode(), 'big'))
    t = TIME
    f0 = 440 * 2 ** ((midi - 69) / 12)

    def noise(low, high):
        sos = signal.butter(2, [low, high], fs=RATE, btype='bandpass', output='sos')
        x = signal.sosfilt(sos, rng.standard_normal(len(t)))
        return x / np.std(x)

    drift = .86 * noise(.8, 3) + .36 * noise(8, 28)
    vibr = np.sin(TAU * (4.83 * t + .21 * np.sin(3.1 * t))) * np.clip((t - .21) * 2, 0, 1)
    cents = bend * np.exp(-t / .035) + drift + vibrato * vibr
    phase = np.cumsum(TAU * f0 * 2 ** (cents / 1200) / RATE)
    pressure = (1 - np.exp(-t / attack)) * (1 + .015 * noise(.6, 5) + .011 * vibr)
    pressure *= np.clip((4 - t) / .13, 0, 1)
    wave = np.zeros_like(t)
    for k in range(1, min(74, int(9500 / f0))):
        hz = k * f0
        gain = k ** -rolloff * np.exp(-(hz / 5500) ** 2)
        for centre, width, amount in bands:
            gain *= 1 + amount * np.exp(-.5 * (np.log2(hz / centre) / width) ** 2)
        # Cylindrical single reed in the low register emphasises odd modes.
        if label == 'LC' and not k % 2:
            gain *= .07 + .45 * min(1, hz / 2300)
        if label.startswith('S') and k == 2:
            gain *= 1.34
        # Higher modes emerge later. Very small correlated fluctuations keep
        # the resonance alive when several seats play in unison.
        tilt = np.maximum(.001, pressure) ** (1 + hz / 1950)
        wave += gain * tilt * np.sin(k * phase + rng.uniform(-np.pi, np.pi))
    wave /= np.std(wave)
    wave += noise(710, 6800) * breath * (pressure + 4.8 * np.exp(-t / .031))
    wave *= np.clip(t / .005, 0, 1)
    # Tapered early reflections, shorter than the articulation envelope.
    dry = wave.copy()
    for lag, amp in [(313, .098), (529, -.064), (911, .039), (1357, .026)]:
        wave[lag:] += amp * dry[:-lag]
    return (.65 * wave / np.max(np.abs(wave))).astype('<f4')


def render(label, midi):
    path = Path('public/snd') / f'{label}{midi}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', str(RATE),
                    '-i', 'pipe:0', '-af', 'loudnorm=I=-21:TP=-3:LRA=7', '-ar', str(RATE),
                    '-b:a', '96k', '-map_metadata', '-1', '-y', str(path)],
                   input=note(label, midi).tobytes(), check=True)
    # Measure encoded output by autocorrelation around the intended period.
    pcm = np.frombuffer(subprocess.check_output(
        ['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', 'pipe:1']), '<f4')
    sustain = pcm[RATE:RATE * 3]
    corr = signal.correlate(sustain, sustain, method='fft')[len(sustain)-1:]
    expected = RATE / (440 * 2 ** ((midi - 69) / 12))
    lo = int(.96 * expected)
    peak = lo + np.argmax(corr[lo:int(1.04 * expected)])
    l, mid, r = corr[peak-1:peak+2]
    period = peak + .5 * (l-r) / (l-2*mid+r)
    error = 1200 * np.log2(expected / period)
    rms = 20 * np.log10(np.std(sustain))
    print(path, round(error, 2), 'cents', round(rms, 1), 'dBFS')
    assert abs(error) < 3 and np.max(np.abs(pcm)) < .96 and -27 < rms < -14


if __name__ == '__main__':
    for prefix, patch in PATCHES.items():
        for anchor in patch[0]:
            render(prefix, anchor)
