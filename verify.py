import csv
from pathlib import Path


def rows(name):
    with open(name, newline='', encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))


import numpy as np
from scipy.signal import butter, sosfilt

for name, expected in [('nominal', .38647), ('double', .19319)]:
    a = np.loadtxt(f'labs/{name}/raw/test.dat', skiprows=1)
    t = np.arange(30000, 40000) * 1e-8
    assert a[0, 0] <= t[0] and a[-1, 0] >= t[-1]
    ripple = np.ptp(np.interp(t, a[:, 0], a[:, 2]))
    print(name, ripple, 'A peak to peak')
    assert round(ripple, 5) == expected
a = np.loadtxt('raw/A_step.dat', skiprows=1)
v = np.interp(np.arange(50001)*1e-8, a[:, 0], a[:, 1])
dip = sosfilt(butter(2, 20e6, fs=1e8, output='sos'), v)[39000:].min()
assert round(dip, 5) == 4.88787
points = [r for r in rows('data/steady.csv') if r['run_id'].startswith(('A_', 'B_'))]
assert len(points) == 18 and all(r['status']=='PASS' for r in points)
corner = min(rows('data/ratio.csv'), key=lambda r: float(r['min_V']))
assert corner['status']=='FAIL' and round(float(corner['min_V']), 5)==4.84659
assert len(rows('data/export.csv')) == 180
print('18 nominal passes, step minimum', dip, 'V, expected violation', corner['min_V'], 'V')
