const TABLE: Record<string, [number, string]> = {
  no_autorizado: [403, "No tienes permiso para hacer eso."],
  sala_no_existe: [404, "No hay ninguna sala con ese código."],
  jefe_ocupado: [409, "Ese equipo ya tiene jefe. Entra como jugador o pídele que te ceda el rol."],
  faltan_jefes: [409, "Cada equipo necesita un jefe para empezar."],
  sala_llena: [409, "La sala está llena."],
  nombre_invalido: [400, "Escribe un nombre de 1 a 20 caracteres."],
  ya_empezada: [409, "La partida ya ha empezado."],
  no_en_juego: [409, "La partida no está en juego."],
  pista_de_voz: [409, "En esta sala la pista se dice en voz alta."],
  ya_hay_pista: [409, "Ya hay una pista en este turno."],
  pista_invalida: [400, "Escribe una pista de una palabra."],
  numero_invalido: [400, "El número debe estar entre 0 y 99."],
  pista_en_tablero: [400, "La pista no puede ser una palabra del tablero."],
  falta_pista: [409, "Falta la pista del jefe antes de revelar cartas."],
  carta_invalida: [400, "Esa carta no existe."],
  ya_revelada: [409, "Esa carta ya está revelada."],
  nada_que_deshacer: [409, "No hay nada que deshacer."],
  pack_pequeno: [400, "El pack elegido no tiene palabras suficientes para ese tablero."],
  pocas_imagenes: [400, "No hay imágenes suficientes para ese tablero."],
  conflicto: [409, "La sala cambió a la vez. Inténtalo otra vez."],
  demasiadas: [429, "Demasiadas peticiones. Espera un momento."],
  origen: [403, "Origen no permitido."],
  datos_invalidos: [400, "Los datos enviados no son válidos."],
  no_sesion: [401, "Inicia sesión para continuar."],
  credenciales: [401, "Correo o contraseña incorrectos."],
  email_en_uso: [409, "Ya existe una cuenta con ese correo."],
  registro_cerrado: [403, "El registro está cerrado. Pide una invitación al administrador."],
  cuenta_bloqueada: [403, "Tu cuenta está bloqueada."],
  limite_salas: [409, "Has alcanzado el máximo de salas activas. Borra alguna para crear otra."],
  creacion_desactivada: [403, "La creación de salas está desactivada ahora mismo."],
  no_encontrado: [404, "No encontrado."],
  password_corta: [400, "La contraseña debe tener al menos 8 caracteres."],
  muerte_subita: [409, "Estáis en muerte súbita: ya no hay pistas ni se puede pasar."],
  falta_cara: [400, "Indica con qué cara juegas (A o B)."],
  altas_cerradas: [403, "El Game Master ha cerrado las altas: ahora no puede entrar nadie nuevo."],
  nombre_repetido: [409, "Ese nombre ya está en uso en la sala. Elige otro."],
  retirado: [403, "El Game Master te ha retirado de la partida. Puedes salir o esperar a que te restaure."],
  vinculo_caducado: [404, "Este código de vinculación ha caducado. Pide otro a la tele."],
  vinculo_no_existe: [404, "No hay ninguna tele esperando con ese código."],
  clave_invalida: [400, "La clave no es válida: revisa los colores o vuelve a leer la carta."],
  no_se_puede: [409, "Esa acción no se puede hacer."],
};

export class AppError extends Error {
  status: number;
  code: string;
  constructor(code: string) {
    super(TABLE[code]?.[1] ?? "Algo ha fallado.");
    this.code = code;
    this.status = TABLE[code]?.[0] ?? 500;
  }
}

/** Convierte los errores `ERR:código` del motor de reglas en AppError. */
export function toAppError(e: unknown): AppError {
  if (e instanceof AppError) return e;
  const m = e instanceof Error ? /^ERR:(\w+)$/.exec(e.message) : null;
  return new AppError(m ? m[1] : "interno");
}
