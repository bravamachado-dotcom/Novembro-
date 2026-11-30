// Configuração do empreendimento. Troque aqui para outro projeto.
export const CONFIG = {
  nome: 'Vista Artefacto by KDS',
  local: 'Santo Antônio de Lisboa · Florianópolis/SC',
  endereco: 'Estrada Caminho dos Açores, 1770 · Santo Antônio de Lisboa',
  // Terreno entre a praia (oeste) e a SC-401 (leste).
  latitude: -27.5089,
  longitude: -48.5178,
  fusoUTC: -3, // Florianópolis não tem horário de verão desde 2019
  diasReserva: 3, // validade padrão de uma reserva
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  supabaseKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
};
