import {
  LuArrowUpDown, LuCarFront, LuCircleCheck, LuDog, LuDumbbell, LuFence,
  LuFlame, LuFlameKindling, LuHouse, LuShieldCheck, LuSnowflake, LuTrees, LuWaves, LuWifi,
} from "react-icons/lu";

const amenityIcons = [
  [/pileta|piscina|natatorio/, LuWaves],
  [/parrilla|parrillero|asador/, LuFlameKindling],
  [/calefaccion|estufa|hogar|gas/, LuFlame],
  [/aire acondicionado|refrigeracion/, LuSnowflake],
  [/quincho|galeria|terraza/, LuHouse],
  [/parque|jardin|patio/, LuTrees],
  [/balcon|cerco/, LuFence],
  [/cochera|garaje|garage|estacionamiento/, LuCarFront],
  [/internet|wifi|wi-fi|fibra/, LuWifi],
  [/seguridad|alarma|vigilancia/, LuShieldCheck],
  [/gimnasio/, LuDumbbell],
  [/ascensor/, LuArrowUpDown],
  [/mascotas/, LuDog],
] as const;

export function Amenities({ amenities }: { amenities: string[] }) {
  return (
    <section className="prose">
      <h2 data-scroll-reveal="text">Comodidades</h2>
      <ul className="amenities">
        {amenities.map((amenity) => {
          const label = amenity.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
          const Icon = amenityIcons.find(([pattern]) => pattern.test(label))?.[1] ?? LuCircleCheck;
          return (
            <li key={amenity}>
              <span className="amenity-icon"><Icon size={20} aria-hidden="true" /></span>
              {amenity}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
