export const canSeeAllFilters = (user) => {
  return (
    !user.hasContractorPermissions ||
    user.hasAgentPermissions ||
    user.hasAuthorisationManagerPermissions ||
    user.hasContractManagerPermissions
  )
}

export const canSeeAppointmentDetailsInfo = (user) => {
  return (
    user.hasAgentPermissions ||
    user.hasContractorPermissions ||
    user.hasContractManagerPermissions
  )
}

export const canScheduleAppointment = (user) => {
  return (
    user.hasAgentPermissions ||
    user.hasContractManagerPermissions ||
    user.hasAuthorisationManagerPermissions
  )
}

export const canSearchForProperty = (user) => {
  return (
    user.hasAgentPermissions ||
    user.hasContractManagerPermissions ||
    user.hasAuthorisationManagerPermissions ||
    user.hasContractorPermissions
  )
}

export const canAccessWorkOrder = (user) => {
  return (
    user.hasAgentPermissions ||
    user.hasContractManagerPermissions ||
    user.hasAuthorisationManagerPermissions ||
    user.hasContractorPermissions
  )
}

// Submitting a follow-on request when closing a work order - this does not
// raise the follow-on work order itself, it asks for one to be raised
export const canRaiseAFollowOnRequest = (user) => {
  // everyone except external contractors
  return !user.hasExternalContractorPermissions
}

export const canSeeWorkOrders = (user) => {
  return (
    user.hasContractorPermissions ||
    user.hasAuthorisationManagerPermissions ||
    user.hasContractManagerPermissions
  )
}

export const canSeeRelatedWorkOrdersTab = (user) => {
  // everyone except external contractors
  return !user.hasExternalContractorPermissions
}

export const canSeeOperativeWorkOrders = (user) => {
  return user.hasOperativePermissions
}

export const canSeeWorkOrder = (user) => {
  return (
    user.hasAgentPermissions ||
    user.hasContractorPermissions ||
    user.hasContractManagerPermissions ||
    user.hasAuthorisationManagerPermissions
  )
}

export const canAssignBudgetCode = (user) =>
  user.hasBudgetCodeOfficerPermissions

export const canAssignFollowOnRelationship = (user) => {
  return (
    user.hasAgentPermissions ||
    user.hasContractManagerPermissions ||
    user.hasAuthorisationManagerPermissions
  )
}
