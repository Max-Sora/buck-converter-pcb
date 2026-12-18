Educational current-feedback PWM | NOT a TPS54202 macro-model
.param vin={vin} f={frequency} T='1/f' L={L}u C={C}u
.param rt={r_top_k}k rb={r_bot_k}k ref={vref} tgt='ref*(1+rt/rb)'
.param Kp={kp} Ki={ki} Ri=4.5
* 1 V represents 1 A of current command. Integral state initialized near load.
Berr err 0 V=(ref-v(fb))*(1+rt/rb)
Bint 0 int I=Ki*1u*v(err)
Cint int 0 1u ic={load}
Bcmd cmd 0 V=min(2,max(-2,v(int)+Kp*v(err)))
Vsense lx li 0
Bratio ratio 0 V=max(0,min(0.92,(tgt+Ri*(v(cmd)-i(Vsense)))/vin))
Vramp ramp 0 PULSE(0 1 0 'T-2n' 1n 1n 'T')
Bpwm pwm 0 V=0.5+0.5*tanh(350*(v(ratio)-v(ramp)))
* Smooth comparator. Off-state reverse current suppressed with finite impedance.
Bsw sw 0 V=v(pwm)*(vin-0.148*i(Vsense))+(1-v(pwm))*(-0.078*i(Vsense)-2000*min(i(Vsense),0))
L1 sw lx 'L' ic=0
Rdcr li reg {dcr}
Resr reg cap {esr}
Cout cap 0 'C' ic='tgt'
R1 reg fb 'rt'
R2 fb 0 'rb'
C6 reg fb 100p ic='tgt-ref'
R3 reg out {r_shunt}
Vmeter out load 0
Iload load 0 {stim}
.options method=gear maxord=2 reltol=0.00005
.tran {dt}n {stop}u 0 {dt}n uic
.end
