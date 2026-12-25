// Modelo de lenguaje de trigramas enriquecido. Aprende al arrancar la función.
// El contexto incluye intención, carácter y variedad de pueblo. No recibe texto de jugadores.
const starters=[
  'Entre todos quiero|Me alegraría|Quiero|Me gustaría|Tengo que|Necesito|Hoy me apetece|Lo que pido es|A ver si logro',
  'Directo al grano:|Voy a|Prefiero|Hoy quiero|No espero más para|Creo que voy a|Ya está bien:|Sin rodeos, toca|Me planto y voy a',
  'Con calma,|Lo práctico es|Tengo que|Necesito|Voy a|Antes de nada voy a|Haciendo cuentas,|Lo sensato hoy es|Poniendo orden, voy a',
  'A veces sueño con|Ojalá pudiera|Me encantaría|Quisiera|Pienso en|Siempre quise|Me ronda la idea de|Imagino el día en que pueda|No dejo de pensar en'
]
const subjects=[
  'terminar el turno|aprender un oficio|ganar algo de dinero|buscar trabajo|echar una mano en el mercado|demostrar lo que valgo trabajando|sacar adelante el turno sin quejas|quedarme al frente del mostrador|cerrar el día con la caja llena|hacer mi trabajo mejor que nadie|no depender de favores en el taller|poner orden en los encargos',
  'buscar algo de comer|conseguir un pan recién hecho|compartir la comida|pasar por la panadería|preparar algo caliente|sentarme a la mesa con calma|probar el guiso de hoy|merendar junto al horno|llevar comida a casa|quitarme el hambre de una vez|invitar a un bocado y escuchar|cocinar algo que huela hasta la plaza',
  'descansar en casa|recuperar fuerzas|pasar un rato a solas|dormir un poco|volver a casa|calentarme junto a la estufa|cerrar la puerta al ruido del barrio|tomar aire sin discusiones|desconectar de los líos de la plaza|bajar las pulsaciones en silencio|echar una siesta merecida|quitarme este cansancio de encima',
  'hablar con alguien|saber qué se cuenta|escuchar a los vecinos|hacer nuevos amigos|visitar a mis amigos|enterarme del último cotilleo|aclarar un malentendido cara a cara|ver quién está de mi lado|sonsacar lo que callan en la esquina|contar lo que vi en el mercado|echar unas risas con gente leal|saludar a medio pueblo y tomar nota',
  'ayudar en la obra|llevar madera a la obra|trabajar en la construcción|hacer algo por el barrio|levantar esos muros cuanto antes|arrimar el hombro en la cuadrilla|comprobar cómo va el andamio|dejar mi huella en la villa|demostrar quién sí cumple en la obra|evitar que nos acusen de vagos|mover tablones antes del anochecer|rematar la fachada de una vez',
  'dar una vuelta por la plaza|ver el río|recorrer las calles|salir a caminar|cruzar el puente|despejar la cabeza en La Vega|observar quién habla con quién|buscar sombra cerca del agua|cambiar de acera si hace falta|pasear lejos de las malas caras|explorar el camino del pinar|respirar aire limpio fuera del centro',
  'ahorrar para el alquiler|encontrar un empleo mejor|pedir un adelanto|poner mis cuentas en orden|evitar que me señalen por deudas|cobrar lo que me deben|vigilar cada moneda que entra|cerrar el mes sin apuros|plantar cara si suben el alquiler|no pedirle ni un favor al casero|guardar un colchón para el invierno|ajustar gastos antes de que aprieten',
  'contar lo que sé|averiguar qué pasó|hablar con la guardia|saber si hay testigos|atar cabos sobre el caso|vigilar a los sospechosos|quitarme el miedo del cuerpo|proteger mi nombre en la investigación|descubrir quién miente en el barrio|no dejar pasar ni una pista|conseguir respuestas de verdad|limpiar este asunto de raíz',
  'pasar tiempo en familia|cuidar a los míos|organizar una cena en casa|escuchar a mi familia|proteger el techo que compartimos|aplacar los nervios de casa|traer leña para que nadie pase frío|cerrar una vieja discusión familiar|compartir un rato sin prisas|defender a los míos en la plaza|mantener la paz bajo el mismo techo|recuperar la calma con mi gente',
  'reunir apoyos|acudir a la asamblea|defender mis ideas|hablar con los votantes|convencer a los indecisos|darle la vuelta a la votación|plantearle cara al alcalde|agitar el debate en la plaza|formar un bando fuerte|exigir cuentas claras al concejo|ganarme a los vecinos del mercado|destapar lo que no funciona en el pueblo',
  'abrir mi propio negocio|invertir en el mercado|ahorrar para abrir una tienda|conseguir un local|hacerle la competencia al mercado|atraer a toda la clientela|negociar mejores precios|tener mi propio cartel en la calle|dejar de trabajar para otros|levantar un puesto con fama|montar una tienda a mi manera|triunfar sin pedir permiso',
  'ganarme la confianza del barrio|hacer nuevas amistades|conocer mejor a mis vecinos|dejar buena impresión hoy|acercarme a quien me cae bien|romper el hielo en la fuente|caer bien sin fingir demasiado|rodearme de gente que sume|ganar aliados para lo que venga|mejorar mi fama en la plaza|enterrar viejas manías|destacar entre tantos vecinos'
]
const endings=[
  'sin dejar a nadie atrás|en cuanto pueda|para bien de la villa|antes de que anochezca|con buena cara y oído atento|si el ambiente lo permite|sin entrar en guerras inútiles|por el bien de casa',
  'cuanto antes|por mi cuenta|sin dar rodeos|antes que los demás|caiga quien caiga|sin pedir permiso a nadie|aunque alguno se pique|que ya va tocando',
  'paso a paso|a buen recaudo|antes de hacer otros planes|como manda la costumbre|sin malgastar un minuto|con los pies en el suelo|mirando bien cada detalle|antes de que se complique',
  'algún día|mirando al río|sin mirar el reloj|y olvidarme de las prisas|lejos de tanto murmullo|mientras cambia el viento|con la cabeza bien alta|soñando a lo grande'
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
