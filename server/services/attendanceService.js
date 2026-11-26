function todayISO() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export async function recordCheckIn(db, profile) {
  const attendanceDate = todayISO()
  const now = new Date().toISOString()

  const { data: existing } = await db
    .from('attendance')
    .select('*')
    .eq('employee_id', profile.id)
    .eq('attendance_date', attendanceDate)
    .maybeSingle()

  if (existing) {
    return {
      attendance: existing,
      isNew: false,
      message: 'Attendance already recorded for today. Original check-in time preserved.',
    }
  }

  const { data, error } = await db
    .from('attendance')
    .insert({
      employee_id: profile.id,
      attendance_date: attendanceDate,
      status: 'present',
      check_in_time: now,
    })
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      const { data: again } = await db
        .from('attendance')
        .select('*')
        .eq('employee_id', profile.id)
        .eq('attendance_date', attendanceDate)
        .single()
      return {
        attendance: again,
        isNew: false,
        message: 'Attendance already recorded for today.',
      }
    }
    throw error
  }

  return {
    attendance: data,
    isNew: true,
    message: 'Attendance recorded successfully.',
  }
}

export async function getSettings(db) {
  const { data } = await db.from('app_settings').select('*').limit(1).maybeSingle()
  return data || {
    working_days: [1, 2, 3, 4, 5, 6],
    weekly_offs: [0],
    default_low_stock_threshold: 10,
  }
}
