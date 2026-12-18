import {
	readFileSync as read,
	writeFileSync as write,
	mkdirSync,
	readdirSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
process.chdir(import.meta.dirname);
const out = "docs/images",
	file = (_, n) => n,
	data = (_, n) => read(n, "utf8").replace(/^\uFEFF/, "");
const csv = (i, n) => {
	const [h, ...rows] = data(i, n).trim().split(/\r?\n/);
	const keys = h.split(",");
	return rows.map((r) =>
		Object.fromEntries(r.split(",").map((v, j) => [keys[j], v])),
	);
};
const col = (a, k) => a.map((x) => +x[k]),
	sum = (a, k) => col(a, k).reduce((s, x) => s + x, 0),
	min = (a, k) => Math.min(...col(a, k)),
	max = (a, k) => Math.max(...col(a, k));
const fmt = (x, d = 2) => Number(x).toFixed(d),
	f = (x) => +fmt(x),
	esc = (x) =>
		String(x)
			.replaceAll("&", "&amp;")
			.replaceAll("<", "&lt;")
			.replaceAll(">", "&gt;");
const navy = "#102a45",
	ink = "#183650",
	muted = "#475f76",
	teal = "#007866",
	blue = "#225bca",
	orange = "#bc430d",
	grid = "#d7e2ec",
	bg = "#f6f9fc",
	pale = "#e1f4ef",
	sand = "#fff0df",
	white = "#fff";
const rect = (x, y, w, h, c, r = 0) =>
	'<rect x="' +
	f(x) +
	'" y="' +
	f(y) +
	'" width="' +
	f(w) +
	'" height="' +
	f(h) +
	'" rx="' +
	r +
	'" fill="' +
	c +
	'"/>';
const txt = (x, y, s, size = 20, c = ink, w = 500, a = "start") =>
	'<text x="' +
	f(x) +
	'" y="' +
	f(y) +
	'" text-anchor="' +
	a +
	'" fill="' +
	c +
	'" font-size="' +
	size +
	'" font-weight="' +
	w +
	'">' +
	esc(s) +
	"</text>";
const mid = (x, y, s, size = 20, c = ink, w = 600) =>
	txt(x, y, s, size, c, w, "middle");
const line = (x, y, u, v, c = grid, w = 1, d = "") =>
	'<path stroke="' +
	c +
	'" stroke-width="' +
	f(w) +
	'" ' +
	(d ? 'stroke-dasharray="' + d + '"' : "") +
	' d="M' +
	f(x) +
	" " +
	f(y) +
	" L" +
	f(u) +
	" " +
	f(v) +
	'" />';
const dot = (x, y, r, c, stroke = white, w = 2) =>
	'<circle cx="' +
	f(x) +
	'" cy="' +
	f(y) +
	'" r="' +
	r +
	'" fill="' +
	c +
	'" stroke="' +
	stroke +
	'" stroke-width="' +
	w +
	'"/>';
const path = (pts, c, w = 4, d = "") =>
	'<polyline points="' +
	pts.map((p) => p.map(f).join(",")).join(" ") +
	'" fill="none" stroke="' +
	c +
	'" stroke-width="' +
	w +
	'" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="' +
	d +
	'"/>';
const svg = (s, w = 800, h = 480) =>
	'<svg xmlns="http://www.w3.org/2000/svg" width="' +
	w +
	'" height="' +
	h +
	'" viewBox="0 0 ' +
	w +
	" " +
	h +
	'" font-family="Arial, sans-serif">' +
	s +
	"</svg>";
const save = (n, s, h = 480) => write(join(out, n + ".svg"), svg(s, 800, h));
const frame = (title, scope, h = 480) =>
	rect(0, 0, 800, h, bg) +
	txt(30, 42, title, 28, navy, 700) +
	txt(30, 74, scope, 19, muted);
const legend = (x, y, c, s, d = "") =>
	line(x, y - 6, x + 34, y - 6, c, 5, d) + txt(x + 45, y, s, 20, c, 700);
const scale = (a, b, c, d) => (x) => c + ((x - a) * (d - c)) / (b - a);
function gridXY(X, Y, xs, ys, x1 = 92, x2 = 758, yt = 134, yb = 396) {
	return (
		xs
			.map(
				(x) => line(X(x), yt, X(x), yb) + mid(X(x), yb + 28, x, 19, muted, 500),
			)
			.join("") +
		ys
			.map(
				(y) =>
					line(x1, Y(y), x2, Y(y)) +
					txt(x1 - 12, Y(y) + 7, y, 19, muted, 500, "end"),
			)
			.join("")
	);
}
const board = data(1, "hardware/buck.kicad_pcb");
const steady = csv(1, "data/steady.csv").filter((r) => /^[AB]_/.test(r.run_id)),
	step = csv(1, "data/step.csv")[0],
	ratio = csv(1, "data/ratio.csv");
assert.equal(steady.filter((r) => r.status === "PASS").length, 18);
assert.equal(fmt(step.min_V, 5), "4.88787");
assert.equal(fmt(min(ratio, "min_V"), 5), "4.84659");
assert.equal(
	ratio.filter((r) => r.tol_ppm == 1000 && r.status === "FAIL").length,
	3,
);
{
	const X = (x) => 130 + (x - 17) * 53,
		Y = (y) => 113 + (y - 10) * 50;
	const pads = csv(1, "hardware/logs/padcheck.csv");
	let a = frame(
		"The high di/dt loop",
		"KiCad geometry   /   Top copper and illustrative inner-plane return",
	);
	a += rect(28, 93, 744, 350, navy, 14);
	const colors = {
		VIN: "#ffbe57",
		SW: "#ff8553",
		GND: "#75dccc",
		FB: "#dca6f7",
		BOOT: "#9eb4cd",
	};
	a +=
		'<clipPath id="crop"><rect x="165" y="94" width="371" height="346"/></clipPath><g clip-path="url(#crop)">';
	for (const m of board.matchAll(
		/\(segment\s+\(start ([\d.]+) ([\d.]+)\)\s+\(end ([\d.]+) ([\d.]+)\)\s+\(width ([\d.]+)\)\s+\(layer "F.Cu"\)\s+\(net "\/?(\w+)"\)/g,
	)) {
		const [, x, y, u, v, w, n] = m;
		a += path(
			[
				[X(+x - 100), Y(+y - 70)],
				[X(+u - 100), Y(+v - 70)],
			],
			colors[n] || "#899bb0",
			f(w * 51),
		);
	}
	for (const p of pads.filter((p) => ["C2", "U1"].includes(p.ref))) {
		a +=
			rect(
				X(+p.x_mm) - 24,
				Y(+p.y_mm) - 16,
				48,
				32,
				colors[p.net] || "#b6c4cd",
				4,
			) + mid(X(+p.x_mm), Y(+p.y_mm) + 7, p.pad, 19, navy, 700);
	}
	a +=
		"</g>" +
		rect(253, 229, 68, 170, "#0b1524", 7) +
		mid(287, 321, "U1", 23, white) +
		mid(371, 146, "C2", 21, white);
	const vp = [
		[X(22.38), Y(14.95)],
		[X(23.8), Y(11.35)],
	];
	a +=
		path(vp, "#e7faff", 4, "7 7") +
		vp.map((p) => dot(...p, 10, navy, colors.GND, 5)).join("");
	a +=
		txt(54, 162, "VIN", 22, colors.VIN, 700) +
		txt(54, 192, "100 nF", 20, white) +
		txt(54, 271, "FB", 21, colors.FB, 700);
	a +=
		txt(554, 157, "GND via", 20, colors.GND, 700) +
		txt(554, 203, "Dashed return", 20, white) +
		txt(554, 231, "on In1 plane", 20, white) +
		txt(554, 321, "SW to L1", 21, colors.SW, 700) +
		txt(554, 391, "C2.1 → U1.3", 23, white, 700) +
		txt(554, 421, "1.70 mm", 22, colors.VIN);
	a += mid(
		400,
		470,
		"C2.1   →   U1.3   →   internal switches   →   U1.1   →   ground   →   C2.2",
		19,
	);
	save("loop", a);
}
{
	let a = frame(
		"One change, half the current ripple",
		"ngspice   /   12 V in   ·   1 A load   ·   28 µF effective   ·   500 kHz",
		610,
	);
	const X = scale(394, 400, 136, 752);
	for (const [j, title, lo, hi, ticks] of [
		[0, "SW (V)", -1, 13, [0, 12]],
		[1, "L1 (A)", 0.75, 1.25, [0.8, 1, 1.2]],
		[2, "ΔV (mV)", -2.2, 2.2, [-2, 0, 2]],
	]) {
		const Y = scale(lo, hi, 242 + j * 135, 136 + j * 135);
		a += txt(14, 193 + 135 * j, title, 18, navy, 700);
		for (const t of ticks)
			a +=
				line(136, Y(t), 752, Y(t)) +
				txt(125, Y(t) + 6, t, 18, muted, 500, "end");
		for (let t = 394; t <= 400; t++)
			a +=
				line(X(t), 136 + j * 135, X(t), 242 + j * 135) +
				(j === 2 ? mid(X(t), 539, t, 19, muted) : "");
		for (const [k, n] of ["nominal", "double"].entries()) {
			const r = csv(1, "labs/" + n + "/result.csv")[0];
			assert.equal(fmt(r.il_pp_A, 5), ["0.38647", "0.19319"][k]);
			const b = data(1, "labs/" + n + "/raw/test.dat")
				.trim()
				.split(/\r?\n/)
				.slice(-4000)
				.map((l) => l.trim().split(/\s+/).map(Number))
				.filter((r) => r[0] * 1e6 >= 393.99999);
			assert.ok(b[0][0] * 1e6 < 394.02);
			a += path(
				b.map((r) => [X(r[0] * 1e6), Y([r[4], r[2], (r[1] - r0()) * 1000][j])]),
				[blue, orange][k],
				k ? 3 : 4,
				k ? "9 5" : "",
			);
			function r0() {
				return Number(r.mean_V);
			}
			if (!j)
				a += legend(
					46 + 375 * k,
					112,
					[blue, orange][k],
					(k ? "30" : "15") + " µH   /   " + fmt(r.il_pp_A, 5) + " A p-p",
					k ? "9 5" : "",
				);
		}
	}
	a +=
		mid(438, 570, "Time (µs)", 20) +
		mid(
			400,
			598,
			"ΔV = raw output relative to its steady mean   ·   Ripple values use 300–400 µs",
			18,
			muted,
			500,
		);
	save("ripple", a, 610);
}
{
	let a = frame(
		"The connector voltage sets the limit",
		"Minimum at J2   /   Educational model   ·   Independent tests",
	);
	const X = scale(4.82, 5, 237, 747);
	for (const x of [4.85, 4.9, 4.95, 5])
		a +=
			line(
				X(x),
				142,
				X(x),
				393,
				x === 4.85 ? orange : grid,
				x === 4.85 ? 3 : 1,
				"6 4",
			) + mid(X(x), 425, x.toFixed(2), 20, muted);
	a += mid(X(4.85), 121, "4.85 V floor", 21, orange, 700);
	for (const [i, [name, sub, v]] of [
		["Steady state", "18 nominal points", min(steady, "min_V")],
		["Load step", "0.1 A to 0.8 A", +step.min_V],
		["Low corner", "13.2 V in, 1 A", min(ratio, "min_V")],
	].entries()) {
		const y = 174 + 90 * i,
			c = i === 2 ? orange : teal;
		a +=
			txt(30, y, name, 22, ink, 700) +
			txt(30, y + 26, sub, 18, muted) +
			line(237, y, 747, y, grid, 2) +
			dot(X(v), y, 10, c) +
			txt(
				X(v) + (i === 0 ? -17 : 17),
				y - 13,
				fmt(v, 5) + " V",
				23,
				c,
				700,
				i === 0 ? "end" : "start",
			);
	}
	a += mid(490, 461, "Minimum output (V)", 20);
	save("margin", a);
}
{
	const src = "raw/A_step.dat";
	data(1, src);
	const series = JSON.parse(
		execFileSync(process.env.SPICE_PYTHON || "python", [
			"-B",
			"-c",
			`import sys,numpy as np,json
from scipy.signal import butter,sosfilt
a=np.loadtxt(sys.argv[1],skiprows=1)
t=np.arange(100000)*1e-8
v=sosfilt(butter(2,20e6,fs=1e8,output='sos'),np.interp(t,a[:,0],a[:,1]))
i=np.interp(t,a[:,0],a[:,3])
j=np.argmin(v[40000:70000])+40000
idx=np.unique(np.r_[39000:50001:10,j])
print(json.dumps(np.column_stack((t[idx]*1e6,v[idx],i[idx])).tolist()))`,
			file(1, src),
		]),
	);
	const low = series.reduce((s, r) => (r[1] < s[1] ? r : s));
	assert.equal(fmt(low[1], 5), fmt(step.min_V, 5));
	const X = scale(390, 500, 108, 751),
		V = scale(4.84, 5.035, 393, 211),
		I = scale(0, 1, 180, 98);
	let a = frame(
		"The 10 µs load ramp",
		"ngspice   /   A   ·   12 V input   ·   J2 voltage filtered at 20 MHz",
	);
	a +=
		rect(X(400), 98, X(410) - X(400), 295, "#dae7f6") +
		gridXY(
			X,
			V,
			[400, 420, 440, 460, 480, 500],
			[4.85, 4.9, 4.95, 5],
			108,
			751,
			98,
			393,
		);
	for (const t of [0.1, 0.8])
		a += txt(96, I(t) + 6, t + " A", 19, muted, 500, "end");
	a +=
		line(108, V(4.85), 751, V(4.85), orange, 2, "6 4") +
		txt(515, V(4.85) - 14, "4.85 V lower limit", 20, orange, 700);
	a +=
		path(
			series.map((r) => [X(r[0]), I(r[2])]),
			teal,
			4,
		) +
		path(
			series.map((r) => [X(r[0]), V(r[1])]),
			blue,
			3,
		) +
		dot(X(low[0]), V(low[1]), 7, blue);
	a +=
		txt(562, 147, "Load current", 20, teal, 700) +
		txt(488, 209, "Connector voltage (V)", 20, blue, 700) +
		txt(X(low[0]) + 14, V(low[1]) + 25, fmt(low[1], 5) + " V", 23, blue, 700) +
		mid(422, 461, "Time (µs)");
	save("transient", a);
}
