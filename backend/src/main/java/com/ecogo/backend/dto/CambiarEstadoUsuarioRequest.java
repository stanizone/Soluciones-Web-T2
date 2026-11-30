package com.ecogo.backend.dto;

import jakarta.validation.constraints.NotNull;

public record CambiarEstadoUsuarioRequest(@NotNull(message = "Indica si la cuenta está activa") Boolean activo) {}
