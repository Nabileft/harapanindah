import type { Kiriman } from './types'

function ringkasMedia(post: Kiriman): string {
  const media = post.media ?? []
  const foto = media.filter((m) => m.jenis === 'foto').length
  const video = media.filter((m) => m.jenis === 'video').length
  if (foto > 0 && video > 0) return `Mengirim ${foto} foto & ${video} video`
  if (video > 0) return `Mengirim ${video} video`
  if (foto > 0) return `Mengirim ${foto} foto`
  return 'Mengirim media'
}

/** Gambar pratinjau saat judul "Thread" di-hover: cuplikan kiriman terbaru. */
export function SampulThread({ posts }: { posts: Kiriman[] }) {
  const terbaru = posts[0]

  if (!terbaru) {
    return (
      <div className="sampul-thread">
        <p className="sampul-thread-atas">Thread</p>
        <p className="sampul-thread-isi">Belum ada kiriman.</p>
      </div>
    )
  }

  const ringkas = terbaru.isi.replace(/\s+/g, ' ').trim()
  const cuplikan = ringkas
    ? `“${ringkas.length > 92 ? `${ringkas.slice(0, 92).trim()}…` : ringkas}”`
    : ringkasMedia(terbaru)

  return (
    <div className="sampul-thread">
      <p className="sampul-thread-atas">
        <span>Thread</span>
        <span>{posts.length} kiriman</span>
      </p>
      <div>
        <p className="sampul-thread-isi">{cuplikan}</p>
        <p className="sampul-thread-penulis">@{terbaru.penulis.username}</p>
      </div>
    </div>
  )
}
