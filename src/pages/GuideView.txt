import NightGuide from '../guides/NightGuide'
import PolarGuide from '../guides/PolarGuide'
import DriveGuide from '../guides/DriveGuide'
import PhotoGuide from '../guides/PhotoGuide'
import SurfaceGuide from '../guides/SurfaceGuide'
import ProgressiveGuide from '../guides/ProgressiveGuide'
import OfficeGuide from '../guides/OfficeGuide'
import BlueGuide from '../guides/BlueGuide'
import NirGuide from '../guides/NirGuide'
import MyopiaGuide from '../guides/MyopiaGuide'

const MAP: Record<string, (p: { go: (p: string) => void }) => JSX.Element> = {
  night: NightGuide,
  drive: DriveGuide,
  photochromic: PhotoGuide,
  surface: SurfaceGuide,
  progressive: ProgressiveGuide,
  office: OfficeGuide,
  blue: BlueGuide,
  nir: NirGuide,
  myopia: MyopiaGuide,
  polar: PolarGuide,
}

export default function GuideView({ id, go }: { id: string; go: (p: string) => void }) {
  const Cmp = MAP[id] || NightGuide
  return <Cmp go={go} />
}
