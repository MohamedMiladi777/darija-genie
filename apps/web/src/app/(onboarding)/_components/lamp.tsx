import Image from "next/image"

const src = "/assets/images/lamp.svg"

export default function LampMark() {
  return (
    <div className="flex w-full justify-center lg:w-auto landscape:w-auto">
      {/* The height follows the screen: clamp(min, preferred, max) keeps it
          between 80 and 240px, and 22dvh scales it with the visible height
          (dvh shrinks while a phone's address bar shows). A fixed 245px
          took 43% of a small phone and pushed Continue off the screen. The
          width follows from the picture's shape (w-auto). */}
      <Image
        src={src}
        alt="Darija Genie lamp"
        width={271}
        height={245}
        className="h-[clamp(5rem,22dvh,15rem)] w-auto max-w-full"
      />
    </div>
  )
}
