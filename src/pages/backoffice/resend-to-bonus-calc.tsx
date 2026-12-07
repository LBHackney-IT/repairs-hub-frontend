import ResendToBonusCalcView from '../../components/BackOffice/ResendToBonusCalc'
import Meta from '../../components/Meta'
import { getQueryProps } from '../../utils/helpers/serverSideProps'
import { DATA_ADMIN_ROLE } from '../../utils/user'

const ResendToBonusCalc = () => {
  return (
    <>
      <Meta title="BackOffice" />
      <ResendToBonusCalcView />
    </>
  )
}

export const getServerSideProps = getQueryProps

ResendToBonusCalc.permittedRoles = [DATA_ADMIN_ROLE]

export default ResendToBonusCalc
