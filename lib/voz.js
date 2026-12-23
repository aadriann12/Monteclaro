// Modelo de lenguaje de trigramas. Aprende al arrancar la función.
// El contexto incluye intención y carácter. No recibe texto de los jugadores.
const starters=[
  'Entre todos quiero|Me alegraría|Quiero|Me gustaría|Tengo que|Necesito',
  'Directo al grano:|Voy a|Prefiero|Hoy quiero|No espero más para|Creo que voy a',
  'Con calma,|Lo práctico es|Tengo que|Necesito|Voy a|Antes de nada voy a',
  'A veces sueño con|Ojalá pudiera|Me encantaría|Quisiera|Pienso en|Siempre quise'
]
const subjects=[
  'terminar el turno|aprender un oficio|ganar algo de dinero|buscar trabajo|echar una mano en el mercado',
  'buscar algo de comer|conseguir un pan recién hecho|compartir la comida|pasar por la panadería|preparar algo caliente',
  'descansar en casa|recuperar fuerzas|pasar un rato a solas|dormir un poco|volver a casa',
  'hablar con alguien|saber qué se cuenta|escuchar a los vecinos|hacer nuevos amigos|visitar a mis amigos',
  'ayudar en la obra|llevar madera a la obra|trabajar en la construcción|hacer algo por el barrio',
  'dar una vuelta por la plaza|ver el río|recorrer las calles|salir a caminar|cruzar el puente',
  'ahorrar para el alquiler|encontrar un empleo mejor|pedir un adelanto|poner mis cuentas en orden',
  'contar lo que sé|averiguar qué pasó|hablar con la guardia|saber si hay testigos',
  'pasar tiempo en familia|cuidar a los míos|organizar una cena en casa|escuchar a mi familia',
  'reunir apoyos|acudir a la asamblea|defender mis ideas|hablar con los votantes',
  'abrir mi propio negocio|invertir en el mercado|ahorrar para abrir una tienda|conseguir un local',
  'ganarme la confianza del barrio|hacer nuevas amistades|conocer mejor a mis vecinos'
]
const endings=[
  'sin dejar a nadie atrás|en cuanto pueda|para bien de la villa|antes de que anochezca',
  'cuanto antes|por mi cuenta|sin dar rodeos|antes que los demás',
  'paso a paso|a buen recaudo|antes de hacer otros planes|como manda la costumbre',
  'algún día|mirando al río|sin mirar el reloj|y olvidarme de las prisas'
]
function train(lines){
  const table=new Map()
  for(const sentence of lines){
    let key='^ ^'
    for(const word of [...sentence.split(' '),'.']){
      const choices=table.get(key)||[]
      choices.push(word)
      table.set(key,choices)
      key=key.split(' ')[1]+' '+word
    }
  }
  return table
}
const models=subjects.map(s=>starters.map((start,i)=>{
  const lines=[]
  for(const a of start.split('|'))for(const b of s.split('|')){
    lines.push(a+' '+b,a+' '+b)
    for(const c of endings[i].split('|'))lines.push(a+' '+b+' '+c)
  }
  return train(lines)
}))
export function speak(topic,trait,random=Math.random){
  const m=models[topic][trait], words=[]
  let key='^ ^'
  for(let i=0;i<24;i++){
    const choices=m.get(key)
    const word=choices[Math.floor(random()*choices.length)]
    if(word==='.')return words.join(' ')+'.'
    words.push(word)
    key=key.split(' ')[1]+' '+word
  }
  return 'Necesito pensar un momento.'
}
export function lineFor(p,plan,context){
  const [,trait,full,energy]=p
  const [poor,caseOpen,family,goal]=context||[]
  const topic=full<30?1:energy<22?2:caseOpen?7:poor?6:
    family&&plan[0]===3?8:goal&&Math.random()<.25?[0,10,9,11,8][goal]:plan[0]
  return speak(topic,trait)
}
