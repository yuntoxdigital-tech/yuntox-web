/**
 * Outline of the documents, built from the product team's notes of November and December 2026. It is not legal
 * text: it says what each section has to cover. Change the version in `domain/consent.ts` with every change.
 */
export interface LegalSection {
  id: string;
  title: string;
  points: readonly string[];
  /** What the legal team still has to deliver or decide. */
  pending?: string;
}

export interface LegalText {
  title: string;
  summary: readonly string[];
  sections: readonly LegalSection[];
}

export const TERMS: LegalText = {
  title: 'Términos y condiciones',
  summary: [
    'YUNTOX te ayuda a dejar por escrito un préstamo entre personas que ya se conocen.',
    'YUNTOX no presta dinero, no lo guarda, no cobra las cuotas y no garantiza que se paguen.',
    'Las condiciones las deciden las dos personas. Solo para mayores de 18 años.',
  ],
  sections: [
    {
      id: 'servicio',
      title: 'Qué es YUNTOX',
      points: [
        'Plataforma tecnológica para documentar y formalizar préstamos entre personas que ya se conocen.',
        'No es banco ni entidad financiera, no capta recursos y no hace intermediación.',
        'No define tasas ni plazos, no interviene en la negociación ni en la entrega del dinero.',
      ],
      pending: 'Razón social, domicilio y medio de contacto de quien ofrece el servicio.',
    },
    {
      id: 'cuenta',
      title: 'Tu cuenta',
      points: [
        'Registro con número de celular, código de verificación y contraseña, que debes cuidar.',
        'Para formalizar hace falta el perfil completo y declarar que los datos son verdaderos.',
        'El servicio es solo para personas mayores de 18 años.',
      ],
      pending: 'Qué pasa con los acuerdos vigentes al dar de baja la cuenta.',
    },
    {
      id: 'simulador',
      title: 'Simulador y referencias',
      points: [
        'Los resultados del simulador son informativos: no son una oferta ni una recomendación financiera.',
        'Las referencias del mercado y legales orientan y no son asesoría legal ni financiera.',
      ],
    },
    {
      id: 'acuerdos',
      title: 'Acuerdos y ligas para compartir',
      points: [
        'Puede iniciarlos quien presta (propuesta) o quien pide (solicitud) y se comparten con una liga.',
        'La otra persona puede aceptar, pedir ajustes o rechazar. Sin respuesta, vence a los 30 días.',
        'Cada cambio después de compartir crea una versión nueva; la liga es la misma y muestra la versión vigente.',
        'Quien inicia decide a quién envía la liga.',
      ],
      pending: 'Quién puede responder una liga y reglas de cancelación y liquidación.',
    },
    {
      id: 'firma',
      title: 'Respaldos, documentos y firma',
      points: [
        'Puede haber documentos de respaldo, referencias, contrato, pagaré, aval y garantía.',
        'Revisar el formato de un archivo no certifica que sea auténtico.',
        'El indicador de protección es una guía visual, no una garantía de cobro.',
        'La firma electrónica se hace con un proveedor externo.',
      ],
      pending: 'Valor legal de cada respaldo, tipo de firma y qué constancias se pueden prometer.',
    },
    {
      id: 'pagos',
      title: 'Costo del servicio',
      points: [
        'La formalización con documentos tiene un costo que paga quien inicia el acuerdo, y se muestra antes de pagar.',
        'En esta versión de prueba no se cobra nada.',
      ],
      pending: 'Reembolsos o créditos si no se firma, plazos para pagar y firmar, y datos de facturación.',
    },
    {
      id: 'usos',
      title: 'Responsabilidades y usos prohibidos',
      points: [
        'Cada persona responde por sus datos y documentos y por tener permiso de sus referencias y de su aval.',
        'Está prohibido usar YUNTOX para prestar al público, cobrar intereses usurarios, suplantar identidad, lavar dinero o subir documentos falsos.',
        'YUNTOX puede suspender cuentas por mal uso.',
      ],
      pending: 'Tope de interés ordinario y moratorio, y obligaciones de prevención de lavado de dinero.',
    },
    {
      id: 'cambios',
      title: 'Cambios y ley aplicable',
      points: ['Cuando cambie la versión de este documento te pediremos aceptarla al entrar.'],
      pending: 'Ley aplicable y tribunales competentes.',
    },
  ],
};

export const PRIVACY: LegalText = {
  title: 'Aviso de privacidad',
  summary: [
    'Pedimos los datos que hacen falta para tu cuenta y para documentar el préstamo.',
    'La otra persona del acuerdo y, si lo hay, el aval ven los datos necesarios para el acuerdo.',
    'Tus datos de identidad se usan solo si das un consentimiento aparte.',
    'En esta versión de prueba los datos se quedan en tu navegador, salvo lo que envíes a la firma de prueba.',
  ],
  sections: [
    {
      id: 'responsable',
      title: 'Quién es responsable de tus datos',
      points: [
        'Marco por confirmar: Ley Federal de Protección de Datos Personales en Posesión de los Particulares.',
      ],
      pending:
        'Razón social, domicilio, medio para ejercer derechos, versión vigente de la ley y autoridad competente.',
    },
    {
      id: 'datos',
      title: 'Qué datos pedimos y para qué',
      points: [
        'Celular y contraseña: crear la cuenta, entrar y enviarte códigos y avisos.',
        'Nombre, fecha de nacimiento, RFC, CURP y domicilio: identificar a las partes en el contrato y el pagaré.',
        'Correo: avisos del acuerdo.',
        'Datos del préstamo: generar la propuesta, la tabla de pagos y los documentos.',
        'Identificación, comprobante de domicilio y referencias: respaldar el acuerdo cuando se pidan.',
        'En la firma, el proveedor puede recabar fotos de la identificación, selfie, video de prueba de vida, datos biométricos, domicilio e IP.',
        'Datos de pago: los trata el proveedor de cobro; YUNTOX no guarda tarjetas.',
      ],
      pending: 'Finalidades primarias y secundarias, medición de uso y cómo negarse a las secundarias.',
    },
    {
      id: 'identidad',
      title: 'Datos de identidad y consentimiento expreso',
      points: [
        'Los datos de identidad, financieros y patrimoniales se tratan con consentimiento expreso y separado.',
        'Los datos biométricos son sensibles y requieren consentimiento expreso y por escrito.',
        'Puedes revocar el consentimiento; sin él no se pueden formalizar acuerdos.',
      ],
      pending: 'Redacción del consentimiento, forma escrita para biométricos y cómo revocarlo.',
    },
    {
      id: 'compartir',
      title: 'Con quién se comparten',
      points: [
        'Con la otra persona del acuerdo y con el aval, lo necesario para el acuerdo.',
        'Con proveedores de firma (DIGID), cobro (Stripe), mensajería, base de datos y hospedaje. Varios pueden operar fuera de México.',
        'Con referencias y aval: declaras que les avisaste y que tienes su permiso.',
      ],
      pending: 'Lista de encargados, países y cómo acreditar el permiso de terceros.',
    },
    {
      id: 'conservacion',
      title: 'Cuánto tiempo se guardan y seguridad',
      points: [
        'Algunos documentos firmados pueden tener que conservarse aunque des de baja tu cuenta.',
        'La versión de prueba guarda los datos en tu navegador sin cifrar: usa solo datos ficticios.',
      ],
      pending: 'Plazos de conservación y medidas de seguridad de la versión real.',
    },
    {
      id: 'derechos',
      title: 'Cómo ejercer tus derechos',
      points: [
        'Puedes pedir acceso, rectificación, cancelación u oposición, y revocar tu consentimiento.',
        'Los documentos de un acuerdo firmado no se pueden borrar mientras deban conservarse.',
      ],
      pending: 'Correo o formulario para la solicitud, requisitos y plazos de respuesta.',
    },
    {
      id: 'baja',
      title: 'Cómo pedir la baja de tu cuenta',
      points: [
        'La baja se pide por el mismo medio que los demás derechos.',
        'En esta versión de prueba, al cerrar sesión se borran de este navegador tus acuerdos, tu perfil, tus aceptaciones y tus ligas.',
      ],
      pending: 'Medio y plazos para dar de baja la cuenta.',
    },
    {
      id: 'ligas',
      title: 'Ligas para compartir',
      points: [
        'Quien reciba una liga puede saber si sigue vigente; para ver algo más necesita una cuenta.',
        'La aplicación no pide acceso a tus contactos.',
      ],
    },
    {
      id: 'cambios',
      title: 'Menores de edad y cambios a este aviso',
      points: [
        'El servicio es solo para mayores de 18 años.',
        'Cuando cambie la versión de este aviso te pediremos aceptarla al entrar.',
      ],
    },
  ],
};
