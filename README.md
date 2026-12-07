# Carnicería Picazo — web de pedidos

App web (Angular 21 + SSR con Express) para armar pedidos y enviarlos por **WhatsApp**.
Si WhatsApp falla, el pedido se puede **descargar como imagen (PNG)**, **compartir** (celulares) o **copiar como texto**.

## Arrancar

```bash
npm install
npm start            # http://localhost:4200 (incluye la API mock)
```

Producción:

```bash
npm run build
npm run serve:ssr:carniceria-picaso     # http://localhost:4000
```

> En producción ejecuta el servidor desde la raíz del proyecto (para que encuentre `data/`) o define `DATA_DIR`.
> Agrega tu dominio en `angular.json → build.options.security.allowedHosts` o con la variable `NG_ALLOWED_HOSTS`.

## Datos (API mock)

Toda la información vive en `data/` y se sirve por el servidor como si fuera un backend real:

| Endpoint        | Archivo              | Contenido                                       |
| --------------- | -------------------- | ----------------------------------------------- |
| `/api/catalog`  | `data/catalog.json`  | Categorías y productos (o Google Sheets, abajo) |
| `/api/store`    | `data/store.json`    | Nombre, WhatsApp, horarios, dirección, entrega  |

Los archivos se leen en cada petición: **editas el JSON y recargas la página**, sin reiniciar.

### Producto

```jsonc
{
  "id": "res-01",              // único, no lo cambies una vez publicado (el carrito lo usa)
  "name": "Ribeye Prime",
  "cut": "Corte fino",         // opcional
  "unit": "kg",                // "kg" | "pz" | "paquete"
  "price": 420.0,              // precio normal
  "inStock": true,
  "image": "ribeye",           // opcional: clave de data/cortes.json, ruta o URL (ver "Imágenes por corte")
  "step": 0.25,                // opcional: incremento (por defecto 0.5 kg / 1 pz)
  "minQty": 1,                 // opcional: mínimo (por defecto = step)
  "promo": {                   // opcional
    "price": 389.0,            // debe ser menor que price, si no se ignora
    "label": "Fin de semana",
    "endsAt": "2026-12-31"     // opcional; después de esa fecha deja de mostrarse sola
  }
}
```

Las promociones se muestran como **"Antes $420.00 · Ahora $389.00"** (sin porcentajes).

### Tienda (`data/store.json`)

- `whatsapp`: número internacional solo dígitos, p. ej. `521XXXXXXXXXX`. **Vacío** = WhatsApp abre y el cliente elige el chat.
- `phoneDisplay`, `address`, `mapsUrl`, `hours` (`[{ "days": "Lunes a sábado", "time": "8:00 – 18:00" }]`): se muestran solo si tienen valor.
- `delivery.pickup` / `delivery.homeDelivery`: opciones que ve el cliente.
- `orderNote`: nota al pie del pedido.

## Google Sheets (opción 1: publicar como CSV)

1. Genera la plantilla: `npm run catalog:csv` → `data/plantilla-google-sheets.csv`.
2. En Google Sheets: **Archivo → Importar** esa plantilla.
3. **Archivo → Compartir → Publicar en la web** → elige la hoja → formato **CSV** → Publicar. Copia la URL.
4. En `data/store.json`:

   ```json
   "catalog": { "source": "sheet", "sheetCsvUrl": "https://docs.google.com/.../pub?output=csv", "cacheSeconds": 60 }
   ```

   (o variables de entorno `CATALOG_SOURCE=sheet` y `CATALOG_SHEET_CSV_URL=...`).

Columnas (una fila por producto; encabezados sin importar mayúsculas/acentos):

`categoria | id | nombre | corte | unidad | precio | disponible | precio_promo | etiqueta_promo | promo_hasta | descripcion | imagen | incremento | minimo`

- `disponible`: `si` / `no` (vacío = sí).
- `precio` acepta `420`, `420.00` o `$1,420.00`.
- `promo_hasta`: `2026-12-31` o `31/12/2026`. Si la fecha no se entiende, la promoción **no** se muestra.

Comportamiento:

- Google tarda unos minutos en reflejar los cambios del CSV publicado, y el servidor guarda caché `cacheSeconds`.
- Si Google falla, se usa el último Sheet bueno en memoria y, si no hay, `data/catalog.json`.
- ⚠️ El CSV publicado es **público**: pon solo precios de venta, nunca costos ni márgenes.
- En modo desarrollo, al final del catálogo se ve la fuente usada (`json`, `sheet`, `sheet-cache`, `json-fallback`).

## Imágenes por corte

Las imágenes se asignan **al corte, no al producto**: una foto de `cerdo/costilla.webp` sirve para "Costilla cargada", "Costilla para asar", etc.

- Índice: `data/cortes.json` (clave, categoría, archivo y palabras clave `alias`).
- Archivos: `public/img/cortes/<categoria>/<corte>.webp`.
- Formato recomendado: **WebP cuadrado 800×800, corte recortado con fondo transparente**, ~40–80 KB. Todas con el mismo estilo/encuadre.

Cómo se asigna cada producto (lo hace el servidor; funciona igual con JSON o Google Sheets):

1. **Manual**: si la columna/campo `imagen` trae una clave (`costilla-cerdo`), se usa esa. También acepta una ruta (`/img/especial.webp`) o URL.
2. **Automática**: si está vacía, busca los `alias` como palabra completa en el nombre (y luego en "corte"), primero entre los cortes de la categoría del producto ("costilla" en *Carne de cerdo* → `costilla-cerdo`, en *Carne de res* → `costilla-res`). Si hay varias coincidencias gana la que aparece primero en el nombre.
3. **Sin imagen**: si no hay coincidencia **o el archivo aún no existe**, se muestra la ilustración genérica (nunca una imagen rota).

Reporte: abre **`/api/catalog/imagenes`** (también enlazado al final del catálogo en modo desarrollo). Muestra qué producto tiene foto, de dónde salió (`manual`, `auto`, `path`) y la lista `missingFiles` con los archivos que faltan y qué productos los usan; empieza por esos.

Las fotos nuevas en `public/img/` se ven al recargar, sin reiniciar el servidor. Si la asignación automática se equivoca, escribe la clave correcta en `imagen`. Para un corte nuevo, agrega una entrada en `data/cortes.json`.

Lista base de fotos a conseguir:

**Res**

| Clave | Archivo | Se asigna si el nombre contiene |
| --- | --- | --- |
| `ribeye` | `public/img/cortes/res/ribeye.webp` | ribeye, rib eye, rib-eye, ojo de costilla |
| `new-york` | `public/img/cortes/res/new-york.webp` | new york, newyork, strip, chuleta de res |
| `t-bone` | `public/img/cortes/res/t-bone.webp` | t bone, tbone, porterhouse |
| `tomahawk` | `public/img/cortes/res/tomahawk.webp` | tomahawk |
| `sirloin` | `public/img/cortes/res/sirloin.webp` | sirloin, aguayon |
| `picana` | `public/img/cortes/res/picana.webp` | picana, picanha, colita de cuadril |
| `filete-res` | `public/img/cortes/res/filete.webp` | filete, file mignon, filet mignon, tenderloin |
| `arrachera` | `public/img/cortes/res/arrachera.webp` | arrachera, falda de res, skirt |
| `diezmillo` | `public/img/cortes/res/diezmillo.webp` | diezmillo, chuck |
| `aguja` | `public/img/cortes/res/aguja.webp` | aguja, aguja nortena |
| `costilla-res` | `public/img/cortes/res/costilla.webp` | costilla, costillar, short rib, agujas cargadas |
| `bistec-res` | `public/img/cortes/res/bistec.webp` | bistec, bisteces, bistek, pulpa, bola |
| `milanesa-res` | `public/img/cortes/res/milanesa.webp` | milanesa, milanesas |
| `molida-res` | `public/img/cortes/res/molida.webp` | molida, picadillo, carne molida |
| `suadero` | `public/img/cortes/res/suadero.webp` | suadero |
| `cecina` | `public/img/cortes/res/cecina.webp` | cecina |
| `chambarete` | `public/img/cortes/res/chambarete.webp` | chambarete, chamorro de res, ossobuco |
| `falda-res` | `public/img/cortes/res/falda.webp` | falda |
| `lengua-res` | `public/img/cortes/res/lengua.webp` | lengua |
| `higado-res` | `public/img/cortes/res/higado.webp` | higado |

**Cerdo**

| Clave | Archivo | Se asigna si el nombre contiene |
| --- | --- | --- |
| `costilla-cerdo` | `public/img/cortes/cerdo/costilla.webp` | costilla, costillas, costillar, spare rib, baby back |
| `chuleta-cerdo` | `public/img/cortes/cerdo/chuleta.webp` | chuleta, chuletas, chuleton |
| `lomo-cerdo` | `public/img/cortes/cerdo/lomo.webp` | lomo, cabeza de lomo |
| `pierna-cerdo` | `public/img/cortes/cerdo/pierna.webp` | pierna |
| `espaldilla` | `public/img/cortes/cerdo/espaldilla.webp` | espaldilla, paleta |
| `maciza` | `public/img/cortes/cerdo/maciza.webp` | maciza, carnitas |
| `filete-cerdo` | `public/img/cortes/cerdo/filete.webp` | filete, solomillo |
| `pastor` | `public/img/cortes/cerdo/pastor.webp` | pastor, adobada, adobado |
| `tocino` | `public/img/cortes/cerdo/tocino.webp` | tocino, panceta, pancita de cerdo |
| `codillo` | `public/img/cortes/cerdo/codillo.webp` | codillo, chamorro |
| `manitas` | `public/img/cortes/cerdo/manitas.webp` | manitas, patitas |
| `molida-cerdo` | `public/img/cortes/cerdo/molida.webp` | molida |

**Pollo**

| Clave | Archivo | Se asigna si el nombre contiene |
| --- | --- | --- |
| `pechuga` | `public/img/cortes/pollo/pechuga.webp` | pechuga, pechugas |
| `pierna-muslo` | `public/img/cortes/pollo/pierna-muslo.webp` | pierna, muslo, piernas, muslos |
| `alas` | `public/img/cortes/pollo/alas.webp` | ala, alas, alitas |
| `pollo-entero` | `public/img/cortes/pollo/entero.webp` | entero, pollo entero |
| `milanesa-pollo` | `public/img/cortes/pollo/milanesa.webp` | milanesa, milanesas, empanizado |
| `molida-pollo` | `public/img/cortes/pollo/molida.webp` | molida |
| `menudencias` | `public/img/cortes/pollo/menudencias.webp` | menudencia, menudencias, molleja, mollejas, higados |

**Embutidos**

| Clave | Archivo | Se asigna si el nombre contiene |
| --- | --- | --- |
| `chorizo` | `public/img/cortes/embutidos/chorizo.webp` | chorizo |
| `longaniza` | `public/img/cortes/embutidos/longaniza.webp` | longaniza |
| `salchicha` | `public/img/cortes/embutidos/salchicha.webp` | salchicha, salchichas |
| `jamon` | `public/img/cortes/embutidos/jamon.webp` | jamon |

## Estructura

```
data/                      catálogo, tienda, cortes (imágenes) y plantilla CSV
public/img/cortes/         fotos genéricas por corte
scripts/catalog-to-csv.mjs genera la plantilla para Sheets
src/server.ts              Express: /api/catalog, /api/store + SSR
src/server/                lectura JSON/CSV, normalización y asignación de imágenes por corte
src/app/core/models        modelos (Product, Category, StoreInfo, Order…)
src/app/core/services      CatalogService, CartService (localStorage), OrderService (WhatsApp / imagen)
src/app/home               hero, ofertas, catálogo, cómo pedir
src/app/cart               panel lateral del pedido
src/app/checkout           datos del cliente, envío y ticket exportable
```

Los datos del cliente (nombre, teléfono, dirección) **no se guardan**: solo se usan para armar el mensaje. El carrito sí se guarda en el navegador (`localStorage`).
