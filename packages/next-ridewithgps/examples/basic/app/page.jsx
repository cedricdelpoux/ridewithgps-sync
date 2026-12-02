import {getRoutes, getActivities} from "next-ridewithgps/routes"

export default async function Page() {
  const [routes, activities] = await Promise.all([getRoutes(), getActivities()])

  return (
    <>
      <h1>Routes</h1>
      <ul>
        {routes.map(({id, name, distance, html_url}) => (
          <li key={id}>
            <a href={html_url}>{name}</a> ({Math.round(distance / 1000)} km)
          </li>
        ))}
      </ul>
      <h1>Activities</h1>
      <ul>
        {activities.map(({id, name, distance, html_url}) => (
          <li key={id}>
            <a href={html_url}>{name}</a> ({Math.round(distance / 1000)} km)
          </li>
        ))}
      </ul>
    </>
  )
}
