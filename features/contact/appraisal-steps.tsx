const steps = [
  { title: "Tasamos", text: "Visitamos la propiedad y te damos un valor según lo que se vende y alquila en la zona." },
  { title: "Publicamos", text: "Sacamos las fotos y la publicamos en esta web y en nuestro Instagram." },
  { title: "Mostramos", text: "Atendemos las consultas y coordinamos las visitas con interesados reales." },
  { title: "Firmamos", text: "Te acompañamos con la documentación hasta la escritura o el contrato." },
];

export function AppraisalSteps() {
  return (
    <ol className="steps">
      {steps.map((step) => (
        <li key={step.title}>
          <h3>{step.title}</h3>
          <p>{step.text}</p>
        </li>
      ))}
    </ol>
  );
}
