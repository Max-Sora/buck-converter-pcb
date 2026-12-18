# 12 V to 5 V Buck Converter

**Simulation · 12 V, 1 A, 500 kHz.** Doubling the inductance from 15 to 30 µH reduced peak-to-peak current ripple from 0.38647 A to 0.19319 A. The connector voltage still misses its lower limit in a separate tolerance sweep.

[Visual case study](https://soramax.xyz/hardware/buck/) · [Reproduce](#reproduce) · [Results](#results) · [All hardware projects](https://soramax.xyz/hardware/)

[![Oblique KiCad rendering of the fan supply with J1, the feedback divider, U1, L1 and C4/C5 identified.](docs/images/buck-1600.webp)](docs/images/buck-1600.webp)

*Follow the power path from J1 to the right. The feedback tap sits upstream of the current shunt R3.*

## What happens to a 5 V rail when the load jumps?

The fan sees a different voltage from the regulator. A 20 mΩ current shunt sits between the feedback point and connector J2. At 1 A that costs 20 mV before any drop in the traces or contacts. The layout keeps the switching node short and routes the feedback sense line away from the inductor.

Compare [the schematic](hardware/buck.kicad_sch) with [the board](hardware/buck.kicad_pcb). The [ngspice load-step deck](models/A_step.cir) models current feedback for teaching purposes. It does not reproduce the TPS54202 control loop.

[![Close-up of C2 and the three power pins on U1 with a dashed ground return between vias.](docs/images/loop.svg)](docs/images/loop.svg)

*The 1.70 mm VIN segment connects C2 to U1. The dashed path illustrates the return through the inner ground plane.*

Two inductor and capacitor combinations passed all 18 nominal steady-state checks. A separate experiment held the effective capacitance and load fixed while doubling the inductance. The 15 µH result closely tracks the ideal calculation of 0.389 A peak to peak.

## Results

The nominal sweep used 10.8, 12 and 13.2 V at 0.1, 0.5 and 1 A. The 27 °C model used precharged outputs. Connector voltage was sampled at 100 MS/s with a 20 MHz low-pass filter. Steady-state limits were 4.85–5.15 V and 50 mV peak to peak.

| Test | Conditions | Result |
| --- | --- | --- |
| Nominal A | 15 µH / 28 µF | 9 of 9 pass |
| Nominal B | 10 µH / 20 µF | 9 of 9 pass |
| Load step | 12 V, A, 10 µs ramp | 4.88787 V min |
| Low corner | 0.581 V ref, 0.1% divider, 8.704 mΩ path | 4.84659 V min |
| Ripple sweep | 12 V, 1 A, 28 µF | 300–400 µs window |

[Steady points](data/steady.csv) · [Load step](data/step.csv) · [Corners](data/ratio.csv) · [15 µH](labs/nominal/result.csv) · [30 µH](labs/double/result.csv)

At 13.2 V input and 1 A load, a low reference, divider tolerance and estimated copper resistance plus an assumed 5 mΩ left a 3.41 mV shortfall. A separate automated test replay used 180 samples from the nine nominal A windows.

The [180-sample export](data/export.csv) feeds the [offline test pipeline](https://github.com/Max-Sora/hardware-test-automation).

[![Switch voltage, inductor current and output ripple on a common time axis for 15 and 30 µH.](docs/images/ripple.svg)](docs/images/ripple.svg)

*Doubling the inductance nearly halved the simulated current ripple, from 0.38647 A to 0.19319 A peak to peak.*

[![The 10 µs current ramp and the resulting voltage dip at the fan connector.](docs/images/transient.svg)](docs/images/transient.svg)

*The dip follows the current ramp. J2 recovered to within 50 mV of 5 V in 42.68 µs after the ramp ended.*

[![Three independent connector minima compared with a 4.85 V lower limit.](docs/images/margin.svg)](docs/images/margin.svg)

*The 0.1 to 0.8 A load step bottomed at 4.88787 V. The separate low corner crossed the limit.*

## Reproduce

The check resamples the saved ngspice traces at 100 MS/s. Expect both ripple values, 18 nominal passes, a 4.88787 V step minimum and the expected 4.84659 V violation. The extracts retain the steady window and the first 502 µs of the transient. The KiCad 10 CAD render is a fixed export with the board rotated −32°, 0°, −12°.

From the repository root, use an activated Python 3.11.9 environment and Node.js 24.22.0.

~~~sh
python -m pip install -r requirements.txt
python verify.py
node figures.mjs
~~~

[Verification](verify.py) prints results to the terminal. The [plot script](figures.mjs) rebuilds the SVG figures in [docs/images](docs/images).

## What remains open

Four-layer PCB candidate and educational controller model. No prototype or bench data. Fabrication is on hold.

Revisit the divider and resistance budget, then verify loop stability with a device-specific model before considering a board build.
