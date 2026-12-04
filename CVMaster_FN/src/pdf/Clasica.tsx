import { formatoMes, periodo, type CvArmado } from '@cvmaster/shared'
import { Document, Font, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import negrita from 'dejavu-fonts-ttf/ttf/DejaVuSansCondensed-Bold.ttf?url'
import normal from 'dejavu-fonts-ttf/ttf/DejaVuSansCondensed.ttf?url'
import type { ReactNode } from 'react'
import { ESTADOS, NIVELES } from '../lib/textos.ts'

// Las fuentes estándar de PDF corrompen lo que no es latino básico (Ł, →, ≥)
Font.register({ family: 'CV', fonts: [{ src: normal }, { src: negrita, fontWeight: 700 }] })

// Sin separación con guiones: los ATS leerían "desarro- llo". Solo se parte lo
// que no cabría en una línea y se saldría de la hoja.
Font.registerHyphenationCallback((p) => (p.length > 40 ? (p.match(/.{1,20}/gsu) ?? [p]) : [p]))

const s = StyleSheet.create({
  pagina: { paddingVertical: 42, paddingHorizontal: 48, fontFamily: 'CV', fontSize: 9.5, lineHeight: 1.4, color: '#16242f' },
  nombre: { fontWeight: 700, fontSize: 22, lineHeight: 1.2 },
  titular: { fontSize: 12, marginTop: 2 },
  contacto: { marginTop: 4, color: '#44525e' },
  enlace: { color: '#44525e', textDecoration: 'none' },
  seccion: { marginTop: 14 },
  tituloSeccion: { fontWeight: 700, fontSize: 12, paddingBottom: 2, marginBottom: 6, borderBottomWidth: 1, borderBottomColor: '#16242f' },
  item: { marginBottom: 7 },
  negrita: { fontWeight: 700 },
  suave: { color: '#44525e' },
  vineta: { flexDirection: 'row', marginTop: 2 },
})

function Seccion({ titulo, hay, children }: { titulo: string; hay: boolean; children: ReactNode }) {
  if (!hay) return null
  return (
    <View style={s.seccion}>
      <Text style={s.tituloSeccion} minPresenceAhead={40}>{titulo}</Text>
      {children}
    </View>
  )
}

/** El destino queda completo; solo se acorta el texto visible para que quepa. */
function Enlace({ url }: { url: string }) {
  const texto = url.replace(/^https?:\/\//, '').replace(/\/$/, '')
  return <Link src={url} style={s.enlace}>{texto.length > 70 ? texto.slice(0, 69) + '…' : texto}</Link>
}

const unir = (l: string[], sep = '  |  ') => l.filter(Boolean).join(sep)

/** Plantilla de una columna: orden de lectura lineal y texto seleccionable. */
export function Clasica({ cv, titulo }: { cv: CvArmado; titulo: string }) {
  const p = cv.perfil
  const enlaces = [p.linkedin, p.github, p.web].filter(Boolean)
  return (
    <Document title={titulo} author={p.nombre} language="es">
      <Page size="A4" style={s.pagina}>
        <Text style={s.nombre}>{p.nombre}</Text>
        {p.titular !== '' && <Text style={s.titular}>{p.titular}</Text>}
        <Text style={s.contacto}>{unir([p.emailContacto, p.telefono, p.ciudad])}</Text>
        {enlaces.map((e) => <Enlace key={e} url={e} />)}

        <Seccion titulo="Resumen" hay={cv.resumen !== ''}>
          <Text>{cv.resumen}</Text>
        </Seccion>

        <Seccion titulo="Experiencia" hay={cv.experiencias.length > 0}>
          {cv.experiencias.map((e) => (
            <View key={e.id} style={s.item}>
              <View wrap={false} minPresenceAhead={20}>
                <Text style={s.negrita}>{e.puesto}, {e.empresa}</Text>
                <Text style={s.suave}>{periodo(e.inicio, e.fin)}</Text>
              </View>
              {e.descripcion !== '' && <Text>{e.descripcion}</Text>}
              {e.logros.map((l, i) => (
                <View key={i} style={s.vineta} wrap={false}>
                  <Text style={{ width: 12 }}>•</Text>
                  <Text style={{ flex: 1 }}>{l}</Text>
                </View>
              ))}
            </View>
          ))}
        </Seccion>

        <Seccion titulo="Proyectos" hay={cv.proyectos.length > 0}>
          {cv.proyectos.map((x) => (
            <View key={x.id} style={s.item}>
              <Text style={s.negrita} minPresenceAhead={20}>{x.nombre}</Text>
              {x.descripcion !== '' && <Text>{x.descripcion}</Text>}
              {x.tecnologias.length > 0 && <Text style={s.suave}>Tecnologías: {x.tecnologias.join(', ')}</Text>}
              {[x.urlDemo, x.urlRepo].filter(Boolean).map((u) => <Enlace key={u} url={u} />)}
            </View>
          ))}
        </Seccion>

        <Seccion titulo="Estudios" hay={cv.estudios.length > 0}>
          {cv.estudios.map((e) => (
            <View key={e.id} style={s.item} wrap={false}>
              <Text style={s.negrita}>{e.carrera}, {e.institucion}</Text>
              <Text style={s.suave}>{periodo(e.inicio, e.fin)} ({ESTADOS[e.estado].toLowerCase()})</Text>
            </View>
          ))}
        </Seccion>

        <Seccion titulo="Habilidades" hay={cv.habilidades.length > 0}>
          <Text>{cv.habilidades.map((h) => h.nombre).join(', ')}</Text>
        </Seccion>

        <Seccion titulo="Idiomas" hay={cv.idiomas.length > 0}>
          <Text>{cv.idiomas.map((i) => `${i.idioma}: ${NIVELES[i.nivel].toLowerCase()}`).join('; ')}</Text>
        </Seccion>

        <Seccion titulo="Certificados" hay={cv.certificados.length > 0}>
          {cv.certificados.map((c) => (
            <View key={c.id} style={s.item} wrap={false}>
              <Text style={s.negrita}>{c.nombre}{c.nivel && ` (${c.nivel})`}</Text>
              <Text style={s.suave}>{c.institucion}, {formatoMes(c.fecha)}</Text>
              {c.enlace !== '' && <Enlace url={c.enlace} />}
            </View>
          ))}
        </Seccion>
      </Page>
    </Document>
  )
}

