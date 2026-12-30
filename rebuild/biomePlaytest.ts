/** The preview and its extended-distance reference share the same world.
 * Browser acceptance installs a read-only observer before ordinary Launch. */
export const biomeReference = import.meta.env.MODE === 'biome-reference'
export const biomePlaytest = import.meta.env.MODE === 'biome-playtest' || biomeReference
export const observeBiomes = biomePlaytest && typeof window !== 'undefined' &&
  Reflect.get(window,'blackoutObserveBiomes') === true
