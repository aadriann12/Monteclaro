// Modelo de lenguaje de trigramas. Aprende al arrancar la función.
// El contexto incluye intención y carácter. No recibe texto de los jugadores.
const starters=[
  'Quiero|Me gustaría|Tengo que|Necesito|Podría|Esta vez quiero',
  'Debería|Voy a|Me conviene|Prefiero|Hoy quiero|Creo que voy a',
  'Tengo que|Necesito|Voy a|Lo mejor será|Debería|Antes de nada voy a',
  'Me encantaría|Sueño con|Me gustaría|Quisiera|Pienso en|Siempre quise'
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
  'en cuanto pueda|cuando tenga un momento|antes de que sea tarde|sin dejar a nadie atrás',
  'por mi cuenta|cuanto antes|en lugar de seguir esperando|antes que los demás',
  'sin perder tiempo|en cuanto pueda|y después organizar el día|antes de hacer otros planes',
  'algún día|cuando tenga un rato|y olvidarme de las preocupaciones|sin mirar el reloj'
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
