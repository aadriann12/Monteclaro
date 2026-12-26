# Monteclaro · Villa viva

[Visitar la ciudad](https://monteclaro-vivo.vercel.app)

Monteclaro empieza con 12 habitantes en una ciudad de cuatro barrios residenciales y La Vega al este. Tiene cinco comercios, ocho viviendas compartidas, seis parcelas en el casco urbano y tres solares al otro lado del puente. Caben hasta 60 personas vivas y se conservan hasta 300 fichas históricas por partida.

## Dos formas de visitar Monteclaro

**Mi partida** es editable y vive en este navegador. **[Villa común](https://monteclaro-vivo.vercel.app/?villa=comun)** abre una historia pública independiente, de solo lectura y con hora de Madrid. La pausa de cada visitante solo detiene su vista. No se suben partidas ni mensajes privados a la villa común.

## La Vega

Pulsa **La Vega →** para cruzar el puente de La Ribera o **▶ Observar** para que la cámara siga a los vecinos y cambie de protagonista cada 26 segundos si hay varios de excursión. El martillo abre la lista de visitantes, las obras y el cuaderno. También puedes pulsar un lugar en el mapa para consultar su actividad y quién ha trabajado allí. Sin visitantes, la cámara espera en La Vega.

La laguna ofrece pesca y el pinar aporta leña y moras desde el principio. Después se levantan, en orden, el Taller del Roble, el invernadero y el quiosco de música. Las herramientas mejoran la pesca y la recolección. El huerto necesita siembra, riego y cuatro horas de maduración antes de la cosecha. A partir de las 18:00 pueden reunirse al menos dos músicos para dar un concierto y estrechar lazos.

Los vecinos salen de 07:00 a 21:00, y dejan de iniciar turnos de obra a las 19:30. Cada obra nueva necesita 32 turnos presenciales repartidos en cuatro fases. Cada fase consume 6 de madera y 12 monedas, sin gastar la reserva de una carga de calefacción por casa ocupada. Tras cada turno de 34 minutos hay una espera mínima de una hora antes de enviar a otra persona. El avance depende de las necesidades y los recursos de la villa. Estas rutinas no hacen peticiones adicionales a Gemini.

## Navidad en Monteclaro

Pulsa el copo de nieve o el abeto de la Plaza Mayor para abrir la previsión de doce horas, ver las estufas y localizar vecinos con frío. En tu partida puedes repartir madera para cubrir hasta un día de calefacción y servir la sopa antes de la cena. En Ajustes puedes desactivar los copos. La ambientación de invierno sigue activa hasta cambiar la edición del juego.

La temperatura es ficticia. El motor calcula las heladas con la hora de Madrid y el día de la partida. Los habitantes llevan bufanda y a partir de −8 °C añaden un gorro. Con frío intenso buscan refugio y recuperan calor con mayor rapidez en una casa con leña. Cada unidad de madera da seis horas de calor a una casa habitada. El primer arranque de la temporada aparta hasta dos cargas por hogar de las reservas de la villa. Se revisan cada hora y a las 17:00 un vecino organiza la ronda de la tarde. A las 20:30 se sirve sopa si hay al menos tres raciones por habitante y aún no se ha servido ese día.

## Cómo jugar

Arrastra el mapa, usa la rueda o dos dedos para acercarte y pulsa a un vecino para seguirlo, leer su biografía o conversar. Con el foco en el mapa, el espacio pausa la simulación. Al reanudar, el reloj vuelve a la hora peninsular española (`Europe/Madrid`), con cambio de hora automático. Los botones 1×, 2× y 4× aceleran el movimiento sin adelantar la hora.

Cada vecino tiene un horario propio, visible en su ficha. A partir de las 22:30 vuelven a casa por turnos y desde las 06:00 se despiertan de forma escalonada. Las viviendas con personas dormidas muestran un indicador de sueño. Durante el descanso quedan fuera de los planes y las conversaciones de IA. En **Mapa → Ver la ciudad completa** puedes orientarte.

- **Interiores** permite visitar el ayuntamiento, las tiendas y las viviendas. Toca los símbolos + para consultar las actas, los turnos o el álbum familiar. Las fichas de los presentes se pueden abrir desde la escena.
- **Habitantes** muestra el pensamiento actual y el estado emocional de cada persona. La compañía reduce la soledad y amortigua el miedo y el duelo. El estrés, los celos y las ambiciones influyen al elegir una actividad. En **Ajustes → Voces y pensamientos** puedes ocultar los bocadillos del mapa.
- **+ Vecino** permite crear un personaje y elegir barrio, aspecto, profesión, carácter, dinero e ideas. Elige un barrio con plazas libres. Cada fundador tiene su propia historia y un secreto. La población crece por nacimientos y por altas manuales. Las obras ya no generan habitantes automáticamente.
- **Tiendas** permite abrir negocios, fijar precios, contratar a vecinos y revisar ventas. Los negocios reponen existencias a las 06:00 y cierran al público a las 22:00. El personal puede cobrar hasta seis monedas por turno. La caja reserva doce para reposición antes de pagar salarios. Los adultos que alquilan pagan cada mañana.
- **Gobierno** muestra las cuatro agrupaciones, sus programas y los resultados de la votación de mediodía. La alcaldía propone un impuesto sobre las ventas. Las obras dependen de la política, los recursos y las parcelas disponibles.
- **Justicia** tiene tres modos. El predeterminado es Realista. En Pacífica se evitan nuevos delitos. Hay robos y asesinatos ficticios, expedientes con pistas, absoluciones y condenas. La guardia avanza los casos automáticamente.
- **Diario** reúne noticias, conversaciones y acceso al modo espectador. Los encuentros pueden generar amistades, parejas e hijos. Los vecinos envejecen un año cada doce días simulados.
- **Editar** permite intervenir en las reservas de alimentos, la sequía o el tesoro.

## Cómo funciona la IA

En la partida editable, con la IA activada y la simulación en marcha, el navegador consulta `POST /api/consejo` aproximadamente cada 30 segundos. Agrupa a los adultos disponibles en una petición. Envía vectores numéricos de sus necesidades y contexto. La red de Monteclaro solo recibe números.

La función ejecuta en Vercel una red neuronal pequeña entrenada por imitación con estados sintéticos. Propone una actividad y una preferencia electoral. Las necesidades urgentes tienen prioridad. El motor local calcula rutas, encuentros, transacciones y sucesos. **Ajustes** indica cuántos planes se recibieron y cuántas acciones llegaron a iniciarse con ellos.

El modelo de trigramas de `lib/voz.js` genera frases en español a partir de un repertorio acotado. Al conversar eliges un tema y el navegador añade detalles de la partida. Las frases pueden repetirse. El chat libre requiere conectar Gemini.

La aplicación funciona sin claves de terceros. Las peticiones consumen la cuota de Vercel del proyecto. Si la función deja de responder, las rutinas locales mantienen la simulación y las conversaciones con el jugador quedan pendientes de recuperar conexión.

## Convivencia y resumen

Los vecinos recuerdan los conflictos por pareja. Un testigo cercano puede defender a uno o mediar entre ambos. La confianza, el temperamento y las disculpas anteriores influyen en las treguas. El motor y el confesionario funcionan sin Gemini.

**Resumen** destaca hasta tres historias de las últimas 12 horas. Al regresar tras 15 minutos o más se resume la ausencia, con un máximo de 24 horas. En la villa común se guarda el minuto de la última visita en este navegador. El diario conserva el detalle. El resumen se calcula con hechos registrados en la partida.

## Gemini privado

La villa pública funciona por sí sola. Para habilitar la función privada para un adulto, configura en Vercel los secretos de producción `GEMINI_API_KEY` y `MONTECLARO_ACCESS_CODE` (código independiente, aleatorio, mínimo 16 caracteres). Usa un proyecto de Google apto con facturación y créditos verificados. El acceso a Vercel Blob privado requiere `BLOB_READ_WRITE_TOKEN` o `BLOB_STORE_ID`. Vuelve a desplegar después de cambiar las variables.

En **Ajustes → Gemini 3.5 Flash-Lite**, introduce únicamente el código de la villa. Se conserva en memoria hasta desconectar o recargar. Usa solamente información ficticia. La función remite a Google el estado resumido de la ciudad y fichas con nombre, edad, economía, rasgos, historia, secreto y un recuerdo reciente. En el chat se añade el mensaje. El parámetro `store` se fija en `false`. El juego guarda intercambios en el navegador. El contador de Blob solo guarda importes, recuentos y marcas de tiempo.

Con Gemini conectado y la pestaña activa, el juego pide como máximo una ronda cada 30 minutos. Se elige un grupo de dos a seis adultos disponibles. Se da prioridad a los protagonistas de una trama reciente y el resto de plazas rota según el tiempo que llevan sin participar. El servidor aplica la misma espera entre rondas de todas las sesiones. El motor local prioriza las necesidades urgentes. Las parejas propuestas por Gemini se buscan para hablar y el intercambio queda en el diario si coinciden. El chat libre admite 280 caracteres por turno, con un intervalo mínimo de doce segundos compartido. Al ocultar o pausar la pestaña se cancelan las solicitudes en curso en el navegador. Las ya enviadas podrían consumir saldo.

La función reserva por adelantado un importe conservador en un registro compartido con escrituras condicionales. La ventana móvil de 31 días se redondea por horas y admite hasta 8 USD y 1.900 reservas. Cada reserva cubre una ronda completa o un turno de chat. Se cuenta un token por byte de JSON más margen y el máximo de salida (580 por grupo o 180 por chat). Las reservas se mantienen en caso de errores de red. Si el registro falla se omite Gemini. El cálculo usa [precios estándar de texto de Google](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite) de 0,30 y 2,50 USD por millón de tokens de entrada y salida. Es una protección de la aplicación. La factura y los créditos disponibles dependen del proveedor y del resto del uso del proyecto.

## Guardado

Cada navegador tiene su propia partida en `localStorage`, con la clave `monteclaro.villa.5`. La partida anterior se conserva aparte y no se migra a este mapa. Al volver, si la simulación estaba activa, se calcula un minuto por minuto de ausencia con un máximo de 24 horas por regreso. Se puede desactivar en **Ajustes**. Este límite corresponde a la partida editable.

La villa común parte de un estado creado por el servidor. `GET /api/villa` recupera la instantánea privada de Vercel Blob, simula los minutos pendientes y devuelve el resultado público. Cada diez minutos simulados se ejecuta en grupo la red de Monteclaro con semilla reproducible. Los vecinos conversan con frases contextuales. Gemini queda fuera de esta simulación.

En producción, `/api/diario` utiliza `CRON_SECRET` y guarda el progreso una vez al día a partir de las 03:00 UTC. El almacén usa `BLOB_READ_WRITE_TOKEN`, con escritura condicional por versión en `comun/monteclaro-1.json`. Si pasan dos días sin guardado, la siguiente lectura intenta guardarlo también. En desarrollo la villa común se conserva en memoria hasta reiniciar el servidor.

## Desarrollo

Con Node.js 22 o superior, ejecuta `npm ci` y después `npm start` y abre http://127.0.0.1:4173. Ejecuta `npm test` para comprobar el motor de simulación y la API. El script opcional `node scripts/train.mjs` vuelve a entrenar la red y escribe sus pesos en `lib/weights.js`.

La publicación usa `public/`, `api/`, `lib/`, `package.json`, `package-lock.json` y `vercel.json`. El mapa activo es `public/assets/villa.webp`. El archivo del mapa ampliado queda fuera del despliegue. Consulta [ARTE.md](ARTE.md) para ver los recursos y sus licencias.
