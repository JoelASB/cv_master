import type { CvArmado } from '@cvmaster/shared'
import { pdf } from '@react-pdf/renderer'
import { Clasica } from './Clasica.tsx'

export const generarPdf = (cv: CvArmado, titulo: string) => pdf(<Clasica cv={cv} titulo={titulo} />).toBlob()
