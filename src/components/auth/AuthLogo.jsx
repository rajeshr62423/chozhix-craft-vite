import React from "react";
import { BrandLogo } from "../common/BrandLogo";

export function AuthLogo({ variant = "dark", layout = "horizontal", size = "md", to = "/" }) {
  return <BrandLogo variant={variant} layout={layout} size={size} to={to} />;
}

export default AuthLogo;
