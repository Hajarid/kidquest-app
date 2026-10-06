import React from 'react'
import { useApp } from '../../context/AppContext'
import KidProgressCard from './KidProgressCard'

export default function DashboardHome({ onReset }) {
  const { children } = useApp()
  return (
    <div className="space-y-4">
      {children.map(child => <KidProgressCard key={child.id} child={child} onReset={() => onReset(child)} />)}
    </div>
  )
}
