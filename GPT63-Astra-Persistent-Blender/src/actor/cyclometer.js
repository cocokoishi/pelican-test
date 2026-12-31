// Five drums read kilometres, with one decimal place in red. Each higher
// drum only moves over the final 1.6 m of the lower drum's ninth step.
export function cyclometer(out,speed,metres){
  out[0]=(Math.max(0,Math.min(1,speed*.015))*2-1)*2.33
  const ticks=Math.floor(metres/100)
  const carry=Math.max(0,Math.min(1,((metres-ticks*100)-98.4)/1.6))
  for(let i=5,place=1;i>0;i--,place*=10){
    const shift=ticks%place===place-1?carry:0
    out[i]=Math.floor(ticks/place)%10+shift
  }
  return out
}
