import Image from 'next/image';

const STEPS = [
  {
    image: 'onboarding-calculator',
    title: 'Calcula antes de acordar',
    description: 'Simula montos, intereses, fechas y cuotas antes de compartir una propuesta.',
  },
  {
    image: 'onboarding-conditions',
    title: 'Define las condiciones',
    description: 'Elige los respaldos, revisa la información y conserva el historial de tu acuerdo.',
  },
  {
    image: 'onboarding-share',
    title: 'Comparte con tu contraparte',
    description: 'Cada participante puede aceptar la propuesta o solicitar ajustes.',
  },
  {
    image: 'onboarding-tracking',
    title: 'Da seguimiento a los pagos',
    description: 'Consulta el calendario y los registros de pagos desde Mis acuerdos.',
  },
] as const;

export const Steps = () => (
  <section className="bg-canvas">
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <h2 className="max-w-xl text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
        De la plática a un acuerdo por escrito
      </h2>
      <ol className="mt-10 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(({ image, title, description }) => (
          <li key={image}>
            <div className="grid place-items-center rounded-card border border-line bg-white p-4">
              <Image src={`/illustrations/${image}.svg`} alt="" width={240} height={180} unoptimized />
            </div>
            <h3 className="mt-5 text-lg font-extrabold">{title}</h3>
            <p className="mt-2 leading-relaxed text-muted">{description}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
);
