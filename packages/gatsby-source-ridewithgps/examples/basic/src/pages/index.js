import {graphql} from "gatsby"
import React from "react"

const PageIndex = ({data: {allRideWithGpsRoute, allRideWithGpsActivity}}) => (
  <>
    <h1>Routes</h1>
    <ul>
      {allRideWithGpsRoute.nodes.map((route) => (
        <li key={route.id}>
          <a href={route.html_url}>{route.name}</a> (
          {Math.round(route.distance / 1000)} km)
        </li>
      ))}
    </ul>
    <h1>Activities</h1>
    <ul>
      {allRideWithGpsActivity.nodes.map((activity) => (
        <li key={activity.id}>
          <a href={activity.html_url}>{activity.name}</a> (
          {Math.round(activity.distance / 1000)} km)
        </li>
      ))}
    </ul>
  </>
)

export default PageIndex

export const pageQuery = graphql`
  query IndexQuery {
    allRideWithGpsRoute(sort: {created_at: DESC}) {
      nodes {
        id
        name
        distance
        html_url
      }
    }
    allRideWithGpsActivity(sort: {departed_at: DESC}) {
      nodes {
        id
        name
        distance
        html_url
      }
    }
  }
`
