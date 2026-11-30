// Configuração do empreendimento Armani Residences by Embraed.
export const CONFIG = {
  nome: 'Armani Residences',
  assinatura: 'by Embraed',
  local: 'Barra Sul · Balneário Camboriú/SC',
  // Barra Sul, de frente para o mar (leste).
  latitude: -26.9990,
  longitude: -48.6285,
  fusoUTC: -3, // sem horário de verão desde 2019
  diasReserva: 3, // validade padrão de uma reserva

  // Condição da fase atual: sócio-fundador, 100% em 18 mensais direto com a construtora.
  precoM2: 50000,
  precoLancamentoM2: 110000, // tabela prevista no lançamento (projeção)
  lancamento: 'dez/2027',
  parcelas: 18,

  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  supabaseKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
};
