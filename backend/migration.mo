import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Set "mo:core/Set";
import Array "mo:core/Array";

module {
  // Types hoisting to migration code
  public type UserType = {
    #admin;
    #teacher;
  };
  public type UserProfile = {
    displayName : Text;
    userType : UserType;
  };
  public type SchoolClass = {
    className : Text;
    sections : Set.Set<Text>;
  };

  type OldActor = {
    userProfiles : Map.Map<Principal, UserProfile>;
    schoolClass : Map.Map<Text, SchoolClass>;
  };

  type NewActor = {
    userProfiles : Map.Map<Principal, UserProfile>;
    schoolClasses : Map.Map<Text, SchoolClass>;
  };

  public func run(old : OldActor) : NewActor {
    { old with schoolClasses = old.schoolClass; userProfiles = old.userProfiles };
  };
};
