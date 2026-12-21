import React from 'react'

const BalanceCard = (props) => {
  return (
    <div className={`balance-card ${props.type}`}>
      <p className="balance-label"> {props.title}</p>
      <h2>{props.amount}</h2>
      <p className="balance-change">
        {props.change}
      </p>
    </div>
  )
}

export default BalanceCard;
