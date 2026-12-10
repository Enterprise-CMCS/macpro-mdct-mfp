// USERS

import { StateAbbr } from "../constants/constants";

export enum UserRoles {
  ADMIN = "mdctmfp-bor", // "MDCT MFP Business Owner Representative"
  HELP_DESK = "mdctmfp-help-desk", // "MDCT MFP Help Desk"
  INTERNAL = "mdctmfp-cms-internal-user", // "MDCT MFP Internal User"
  APPROVER = "mdctmfp-approver", // "MDCT MFP Approver"
  STATE_USER = "mdctmfp-state-user", // "MDCT MFP State User"
}

export const isUserRole = (role: string): role is UserRoles => {
  return Object.values(UserRoles).includes(role as UserRoles);
};

export interface User {
  role: UserRoles;
  state?: StateAbbr;
  email: string;
  fullName: string;
}

export interface MFPUser {
  email: string;
  given_name: string;
  family_name: string;
  full_name: string;
  state?: string;
  userRole?: string;
  userIsAdmin?: boolean;
  userIsReadOnly?: boolean;
  userIsEndUser?: boolean;
}

export interface UserContextShape {
  user?: MFPUser;
  showLocalLogins?: boolean;
  logout: () => Promise<void>;
  loginWithIDM: () => void;
  updateTimeout: () => void;
  getExpiration: Function;
}
